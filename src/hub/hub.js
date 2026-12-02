import './hub.css';
import { hub } from '../games.js';
import { getBest, getSetting, setSetting } from '../core/store.js';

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
      <a class="hub-join" href="#/rejoindre">Rejoindre une partie</a>
    </header>
    <main class="hub-grid"></main>
    <footer class="hub-foot">
      <span>Version du ${new Date(__BUILD__).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</span>
      <button class="hub-update">Forcer la mise à jour</button>
    </footer>`;
  root.querySelector('.hub-update').onclick = forceUpdate;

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
    a.innerHTML = `<canvas class="hub-thumb" width="256" height="256"></canvas>
      <span class="hub-title"></span>
      <span class="hub-meta"><span class="hub-badges"></span><span class="hub-best"></span></span>`;
    a.querySelector('.hub-title').textContent = g.title;
    for (const m of new Set(modes.map((x) => x.mode))) a.querySelector('.hub-badges').append(badge(m));
    const best = getBest(g.id);
    a.querySelector('.hub-best').textContent = best ? `Record : ${best}` : '';
    paintThumb(g, a.querySelector('canvas'));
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
// modes : les entrées du registre pour ce jeu (voir hub dans games.js).
export function renderMenu(root, modes) {
  const g = modes[0];
  root.innerHTML = `
    <div class="menu">
      <a class="menu-back" href="#/" aria-label="Retour au hub">‹ Jeux</a>
      <canvas class="menu-thumb" width="512" height="512"></canvas>
      <h1 class="menu-title"></h1>
      <nav class="menu-modes"></nav>
    </div>`;
  root.querySelector('.menu-title').textContent = g.title;
  paintThumb(g, root.querySelector('canvas'));
  const list = root.querySelector('.menu-modes');
  for (const m of modes) {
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
  if (modes.some((m) => m.mode === 'multi')) {
    const j = document.createElement('a');
    j.className = 'menu-mode menu-join';
    j.href = '#/rejoindre';
    j.textContent = 'Rejoindre une partie (code ou QR)';
    list.append(j);
  }
  if (g.customize) {
    // Personnalisation propre au jeu (ex. tenue du soldat), affichée à la place du menu
    const c = document.createElement('button');
    c.className = 'menu-mode menu-join';
    c.textContent = 'Personnaliser';
    c.onclick = () => g.customize(root, () => renderMenu(root, modes));
    list.append(c);
  }
}
