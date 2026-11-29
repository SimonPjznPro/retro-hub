import './hub.css';
import { games } from '../games.js';
import { getBest, getSetting, setSetting } from '../core/store.js';

const SETTINGS = [['sound', 'Son'], ['vibration', 'Vibration']];

// Écran d'accueil : réglages + grille de jeux (vignette, nom, record, badge solo/multi).
export function renderHub(root) {
  root.innerHTML = `
    <header class="hub-head">
      <h1>Retro Hub</h1>
      <div class="hub-settings"></div>
    </header>
    <main class="hub-grid"></main>`;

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
