import './hub.css';
import { games } from '../games.js';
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

// Écran d'accueil : réglages + grille de jeux (vignette, nom, record, badge solo/multi).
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
  for (const g of games) {
    const a = document.createElement('a');
    a.className = 'hub-card';
    a.href = `#/jeu/${g.id}`;
    a.innerHTML = `<canvas class="hub-thumb" width="256" height="256"></canvas>
      <span class="hub-title"></span>
      <span class="hub-meta"><span class="hub-badge ${g.mode}">${g.mode}</span><span class="hub-best"></span></span>`;
    a.querySelector('.hub-title').textContent = g.title;
    const best = getBest(g.id);
    a.querySelector('.hub-best').textContent = best ? `Record : ${best}` : '';
    g.thumb(a.querySelector('canvas').getContext('2d'), 256, 256);
    grid.append(a);
  }
}
