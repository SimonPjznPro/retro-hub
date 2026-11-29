import './hub.css';
import { games } from '../games.js';

// Écran d'accueil : grille de jeux. Pour l'instant, vignette et record sont des placeholders.
export function renderHub(root) {
  root.innerHTML = `
    <header class="hub-head"><h1>Retro Hub</h1></header>
    <main class="hub-grid">
      ${games.length ? '' : '<p class="hub-empty">Aucun jeu pour l\'instant… ça arrive !</p>'}
    </main>`;
  const grid = root.querySelector('.hub-grid');
  for (const g of games) {
    const a = document.createElement('a');
    a.className = 'hub-card';
    a.href = `#/jeu/${g.id}`;
    a.innerHTML = `<div class="hub-thumb"></div>
      <span class="hub-title"></span>
      <span class="hub-badge ${g.mode}">${g.mode}</span>`;
    a.querySelector('.hub-title').textContent = g.title;
    grid.append(a);
  }
}
