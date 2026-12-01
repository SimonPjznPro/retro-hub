import { drawSoldier, C } from './draw.js';
import { PARTS, SLOTS, myLook, saveLook, randomLook } from './look.js';

// Écran « Mon soldat » (ouvert depuis le menu du jeu) : aperçu animé + une ligne ‹ pièce › par
// emplacement. La tenue est enregistrée à chaque changement ; done() revient au menu.
export function openEditor(root, done) {
  let look = myLook();
  root.innerHTML = `
    <div class="menu">
      <button class="menu-back">‹ Retour</button>
      <h1 class="menu-title">Mon soldat</h1>
      <canvas class="menu-thumb" width="512" height="512"></canvas>
      <div class="perso"></div>
      <div class="perso-actions">
        <button class="menu-mode perso-random">Au hasard</button>
        <button class="menu-mode perso-done">Terminé</button>
      </div>
    </div>`;
  root.querySelector('.menu-back').onclick = root.querySelector('.perso-done').onclick = done;
  const rows = root.querySelector('.perso');

  const set = (next) => {
    look = next;
    saveLook(look);
    paintRows();
  };
  function paintRows() {
    rows.replaceChildren(...SLOTS.map(([key, label], i) => {
      const n = PARTS[key].length, cur = +look[i];
      const row = document.createElement('div');
      row.className = 'perso-row';
      row.innerHTML = `<span class="perso-slot"></span><button aria-label="Précédent">‹</button>
        <span class="perso-name"></span><button aria-label="Suivant">›</button>`;
      row.querySelector('.perso-slot').textContent = label;
      row.querySelector('.perso-name').textContent = PARTS[key][cur].name;
      const [prev, next] = row.querySelectorAll('button');
      const pick = (d) => set(look.slice(0, i) + ((cur + d + n) % n) + look.slice(i + 1));
      prev.onclick = () => pick(-1);
      next.onclick = () => pick(1);
      return row;
    }));
  }
  root.querySelector('.perso-random').onclick = () => set(randomLook());
  paintRows();

  // Aperçu : le soldat vise de gauche à droite et décolle de temps en temps.
  const canvas = root.querySelector('canvas'), ctx = canvas.getContext('2d');
  const t0 = performance.now();
  (function frame(now) {
    if (!canvas.isConnected) return;
    const t = (now - t0) / 1000, flying = Math.sin(t * 0.8) > 0.6;
    const p = {
      alive: true, x: 0, y: flying ? -6 : 0, vx: 0, vy: 0, dir: Math.cos(t * 0.7) < -0.3 ? -1 : 1, hurt: 0,
      aim: -0.3 + Math.sin(t * 0.9) * 0.6 + (Math.cos(t * 0.7) < -0.3 ? Math.PI : 0),
      onGround: !flying, flying, weapon: 'smg', look,
    };
    ctx.fillStyle = C.paper;
    ctx.fillRect(0, 0, 512, 512);
    ctx.save();
    ctx.scale(8, 8);
    ctx.fillStyle = C.grass;
    ctx.fillRect(0, 50, 64, 2);
    drawSoldier(ctx, p, { x: -32, y: -50 }, t);
    ctx.restore();
    requestAnimationFrame(frame);
  })(t0);
}
