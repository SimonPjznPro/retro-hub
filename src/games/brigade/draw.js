import { TILE } from './map.js';
import { P } from './sim.js';
import { drawStickman } from '../../core/stickman.js';

// Dessin de Doodle Brigade, style "gribouillis sur cahier" : papier quadrillé, décors cernés d'encre.
export const W = 640, H = 360;
// Zoom sur le monde (le HUD et les sticks restent à l'échelle 1) : VW x VH = partie du monde visible.
export const ZOOM = 1.35;
export const VW = W / ZOOM, VH = H / ZOOM;
export const C = {
  paper: '#f7f3e8', grid: '#d6e4f0', margin: '#f2b8b8',
  block: '#d9cfb8', hatch: '#b9ad92', ink: '#1d1d27', grass: '#7bc47f',
  flame: '#ff9f1c', flame2: '#ffd23f', fuel: '#4cc9f0', red: '#ff3b4f',
};

// cam = coin haut-gauche de la vue, en coordonnées du monde. À appeler sous ctx.scale(ZOOM).
export function drawWorld(ctx, map, cam) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, VW, VH);
  // Quadrillage du cahier (attaché au monde : on sent le déplacement)
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -(cam.x % TILE); x < VW; x += TILE) (ctx.moveTo(x, 0), ctx.lineTo(x, VH));
  for (let y = -(cam.y % TILE); y < VH; y += TILE) (ctx.moveTo(0, y), ctx.lineTo(VW, y));
  ctx.stroke();

  const i0 = Math.floor(cam.x / TILE), i1 = Math.ceil((cam.x + VW) / TILE);
  const j0 = Math.floor(cam.y / TILE), j1 = Math.ceil((cam.y + VH) / TILE);
  const solid = (i, j) => i < 0 || j < 0 || i >= map.cols || j >= map.rows || map.solid[j * map.cols + i];

  // Blocs : fond + hachures
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      if (!solid(i, j)) continue;
      const x = i * TILE - cam.x, y = j * TILE - cam.y;
      ctx.fillStyle = C.block;
      ctx.fillRect(x, y, TILE, TILE);
      ctx.strokeStyle = C.hatch;
      ctx.beginPath();
      ctx.moveTo(x, y + TILE);
      ctx.lineTo(x + TILE, y);
      ctx.stroke();
    }
  }
  // Contours à l'encre, seulement sur les bords exposés ; herbe sur le dessus
  ctx.lineCap = 'round';
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      if (!solid(i, j)) continue;
      const x = i * TILE - cam.x, y = j * TILE - cam.y;
      if (!solid(i, j - 1)) {
        ctx.strokeStyle = C.grass;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x, y + 2);
        ctx.lineTo(x + TILE, y + 2);
        ctx.stroke();
      }
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (!solid(i, j - 1)) (ctx.moveTo(x, y), ctx.lineTo(x + TILE, y));
      if (!solid(i, j + 1)) (ctx.moveTo(x, y + TILE), ctx.lineTo(x + TILE, y + TILE));
      if (!solid(i - 1, j)) (ctx.moveTo(x, y), ctx.lineTo(x, y + TILE));
      if (!solid(i + 1, j)) (ctx.moveTo(x + TILE, y), ctx.lineTo(x + TILE, y + TILE));
      ctx.stroke();
    }
  }
}

// Soldat : stickman + jetpack dans le dos + arme pointée vers la visée.
export function drawSoldier(ctx, p, cam, t, color = C.ink) {
  const x = p.x - cam.x, y = p.y - cam.y;
  const face = Math.cos(p.aim) >= 0 ? 1 : -1;
  const shoulderY = y - P.h * 0.7;

  // Jetpack (derrière le corps) + flamme
  ctx.fillStyle = '#6b7280';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - face * 9 - 4, shoulderY - 2, 8, 14, 2);
  ctx.fill();
  ctx.stroke();
  if (p.flying) {
    const len = 10 + Math.sin(t * 60) * 4;
    for (const [w, c] of [[5, C.flame], [2.5, C.flame2]]) {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - face * 9 - w, shoulderY + 12);
      ctx.lineTo(x - face * 9 + w, shoulderY + 12);
      ctx.lineTo(x - face * 9, shoulderY + 12 + len * (w / 5));
      ctx.fill();
    }
  }

  const moving = Math.abs(p.vx) > 25;
  const pose = !p.onGround ? 'jump' : moving ? 'run' : 'idle';
  drawStickman(ctx, { x, y, h: 34, pose, t, flip: face < 0, color, ink: C.paper });

  // Arme : du bras vers la visée
  const gx = x + Math.cos(p.aim) * 18, gy = shoulderY + Math.sin(p.aim) * 18;
  ctx.strokeStyle = C.ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, shoulderY);
  ctx.lineTo(gx, gy);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gx - Math.cos(p.aim) * 6, gy - Math.sin(p.aim) * 6);
  ctx.lineTo(gx + Math.cos(p.aim) * 4, gy + Math.sin(p.aim) * 4);
  ctx.stroke();
}

// Ligne de visée en pointillés (quand on vise avec le stick droit).
export function drawAimLine(ctx, p, cam) {
  const x = p.x - cam.x, y = p.y - cam.y - P.h * 0.7;
  ctx.strokeStyle = 'rgb(255 59 79 / .55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(p.aim) * 26, y + Math.sin(p.aim) * 26);
  ctx.lineTo(x + Math.cos(p.aim) * 160, y + Math.sin(p.aim) * 160);
  ctx.stroke();
  ctx.setLineDash([]);
}

export function drawFuel(ctx, fuel) {
  ctx.fillStyle = 'rgb(29 29 39 / .75)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 130, 22, 11);
  ctx.fill();
  ctx.fillStyle = fuel < 0.25 ? C.red : C.fuel;
  ctx.beginPath();
  ctx.roundRect(16, 16, 122 * fuel, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('JETPACK', 20, 27);
}
