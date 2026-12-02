import './hub.css';
import { hub } from '../games.js';
import { getBest, getSetting, setSetting } from '../core/store.js';
import { salon, onSalon, request, createSalon } from '../party/salon.js';
import { openPanel } from '../party/panel.js';
import { games as party, loc, esc, showRules } from '../party/registry.js';

const SETTINGS = [['sound', 'Son'], ['vibration', 'Vibration']];

// Oublie la version en cache (service worker + fichiers) et recharge depuis le réseau.
async function forceUpdate() {
  if (!navigator.onLine) return alert('Pas de connexion : impossible de mettre à jour.');
  try {
    const regs = (await navigator.serviceWorker?.getRegistrations()) ?? [];
    await Promise.all(regs.map((r) => r.unregister()));
    for (const key of await caches.keys()) await caches.delete(key);
  } finally {
    location.reload();
  }
}

// Écran d'accueil : réglages + grille de jeux (vignette, nom, record, badges solo/multi).
// Une carte par jeu ; elle ouvre le menu du jeu (renderMenu), qui liste ses modes.
export function renderHub(root) {
  root.innerHTML = `
    <header class="hub-head">
      <h1>Retro Hub</h1>
      <div class="hub-settings"></div>
      <button class="hub-join">Salon multijoueur</button>
    </header>
    <main class="hub-grid"></main>
    <footer class="hub-foot">
      <span>Version du ${new Date(__BUILD__).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
      <button class="hub-update">Forcer la mise à jour</button>
    </footer>`;
  root.querySelector('.hub-update').onclick = forceUpdate;
  root.querySelector('.hub-join').onclick = () => openPanel();

  const settings = root.querySelector('.hub-settings');
  for (const [key, label] of SETTINGS) {
    const b = document.createElement('button');
    const paint = () => {
      const on = getSetting(key);
      b.textContent = `${label} : ${on ? 'oui' : 'non'}`;
      b.setAttribute('aria-pressed', on);
    };
    b.onclick = () => {
      setSetting(key, !getSetting(key));
      paint();
    };
    paint();
    settings.append(b);
  }

  const grid = root.querySelector('.hub-grid');
  for (const modes of hub) {
    const g = modes[0];
    const a = document.createElement('a');
    a.className = 'hub-card';
    a.href = g.href ?? `#/menu/${g.id}`;
    a.innerHTML = `${g.icon ? `<div class="hub-thumb hub-icon">${g.icon}</div>` : '<canvas class="hub-thumb" width="256" height="256"></canvas>'}
      <span class="hub-title"></span>
      <span class="hub-meta"><span class="hub-badges"></span><span class="hub-best"></span></span>`;
    a.querySelector('.hub-title').textContent = g.title;
    for (const m of new Set(modes.map((x) => x.mode))) a.querySelector('.hub-badges').append(badge(m));
    const best = getBest(g.id);
    a.querySelector('.hub-best').textContent = g.players ?? (best ? `Record : ${best}` : '');
    if (!g.icon) paintThumb(g, a.querySelector('canvas'));
    grid.append(a);
  }
}

// Vignette, redessinée une fois les textures du jeu chargées (g.ready, facultatif).
function paintThumb(g, canvas) {
  const ctx = canvas.getContext('2d');
  const paint = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    g.thumb(ctx, canvas.width, canvas.height);
  };
  paint();
  g.ready?.then(paint);
}

function badge(mode) {
  const b = document.createElement('span');
  b.className = `hub-badge ${mode}`;
  b.textContent = mode;
  return b;
}

// Menu d'un jeu : grande vignette, puis un bouton par mode (avec son record).
// Un mode multi ({ party: id }) se lance dans le salon (voir partyMode). Renvoie { quit }.
// modes : les entrées du registre pour ce jeu (voir hub dans games.js).
export function renderMenu(root, modes) {
  const g = modes[0];
  root.innerHTML = `
    <div class="menu">
      <a class="menu-back" href="#/" aria-label="Retour au hub">‹ Jeux</a>
      ${g.icon ? `<div class="menu-thumb hub-icon">${g.icon}</div>` : '<canvas class="menu-thumb" width="512" height="512"></canvas>'}
      <h1 class="menu-title"></h1>
      <p class="menu-sub"></p>
      <nav class="menu-modes"></nav>
    </div>`;
  root.querySelector('.menu-title').textContent = g.title;
  if (!g.icon) paintThumb(g, root.querySelector('canvas'));
  const list = root.querySelector('.menu-modes');
  const offs = [];
  for (const m of modes) {
    if (m.party) {
      const box = document.createElement('div');
      box.className = 'menu-party';
      list.append(box);
      offs.push(partyMode(box, m, root.querySelector('.menu-sub')));
      continue;
    }
    const a = document.createElement('a');
    a.className = 'menu-mode';
    a.href = m.href ?? `#/jeu/${m.id}`;
    a.innerHTML = '<span class="menu-label"></span><span class="menu-best"></span>';
    a.querySelector('.menu-label').textContent = m.modeLabel ?? 'Jouer';
    a.prepend(badge(m.mode));
    const best = m.mode === 'solo' && getBest(m.id);
    a.querySelector('.menu-best').textContent = best ? `Record : ${best}` : '';
    list.append(a);
  }
  if (g.customize) {
    // Personnalisation propre au jeu (ex. tenue du soldat), affichée à la place du menu
    const c = document.createElement('button');
    c.className = 'menu-mode menu-join';
    c.textContent = 'Personnaliser';
    c.onclick = () => {
      offs.splice(0).forEach((off) => off());
      g.customize(root, () => offs.push(renderMenu(root, modes).quit));
    };
    list.append(c);
  }
  return { quit: () => offs.forEach((off) => off()) };
}

// Mode multi d'un jeu (box) : il se lance dans le salon. Sans salon : en créer un ; dans un salon :
// l'hôte lance la partie pour tout le monde (avec les options du jeu), les autres attendent.
function partyMode(box, m, sub) {
  const meta = party[m.party].meta;
  sub.textContent = loc(meta.summary) ?? '';
  function draw() {
    const { room, busy, error } = salon;
    const players = `${meta.minPlayers === meta.maxPlayers ? meta.minPlayers : `${meta.minPlayers} à ${meta.maxPlayers}`} joueurs`;
    let html;
    if (busy) html = `<p class="note">${esc(busy)}</p>`;
    else if (!room) html = `<button class="menu-mode primary pm-create">Créer un salon pour jouer <small>${players}</small></button>
      <button class="menu-mode menu-join pm-panel">Rejoindre le salon d'un ami</button>`;
    else if (room.state) html = `<p class="note">Une partie est déjà en cours dans le salon.</p>`;
    else if (!room.isHost) html = `<p class="note">Tu es dans le salon ${room.code} : c'est l'hôte qui lance les jeux.</p>`;
    else html = `${(meta.options ?? []).map((o) => `<label class="menu-opt">${esc(loc(o.label))}
        <select data-opt="${o.id}">${o.choices.map((c) => `<option value="${c.id}">${esc(loc(c.label))}</option>`).join('')}</select></label>`).join('')}
      <button class="menu-mode primary pm-start">Lancer pour le salon <small>${room.players.length} / ${players}</small></button>`;
    box.innerHTML = `${m.modeLabel ? `<p class="menu-label">${esc(m.modeLabel)}</p>` : ''}${html}
      ${error ? `<p class="party-error">${esc(error)}</p>` : ''}
      <button class="menu-mode menu-rules">Règles</button>`;
    box.querySelector('.pm-create')?.addEventListener('click', () => (createSalon(), openPanel()));
    box.querySelector('.pm-panel')?.addEventListener('click', () => openPanel());
    box.querySelector('.pm-start')?.addEventListener('click', () => request('start', {
      gameId: m.party,
      options: Object.fromEntries([...box.querySelectorAll('select[data-opt]')].map((s) => [s.dataset.opt, s.value])),
    }));
    box.querySelector('.menu-rules').onclick = () => showRules(meta);
  }
  draw();
  return onSalon(draw);
}
