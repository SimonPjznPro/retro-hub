import { N, KINDS, WAVES, active, pos, pillarExt } from './threats.js';
import { drawStickman } from '../../core/stickman.js';

// Dessin de M. Ouille : plateau, flèches d'alerte, menaces.
export const W = 640, H = 360;
export const CELL = 44;
export const GX = (W - N * CELL) / 2, GY = (H - N * CELL) / 2; // coin haut-gauche de la grille
const RING = 34; // bordure où apparaissent les alertes
export const C = {
  bg: '#1f2430', ring: '#d9d3c4', ringLine: '#c7c0ae', cell: '#ffffff', cell2: '#f1eee6',
  ink: '#16161d', red: '#ff3b4f', yellow: '#ffd23f', fg: '#f4f4f8',
  rock: '#a8713a', rockDark: '#7a4f24', iron: '#3a3d46', smoke: '#cfcfcf',
};

// Centre (x, y) d'un point d'une ligne : a = position le long (cases), th.axis / th.index.
function at(th, a) {
  const along = a * CELL, across = (th.index + 0.5) * CELL;
  return th.axis === 'row' ? [GX + along, GY + across] : [GX + across, GY + along];
}
const angleOf = (th) => (th.axis === 'row' ? (th.dir > 0 ? 0 : Math.PI) : th.dir > 0 ? Math.PI / 2 : -Math.PI / 2);

export function drawBoard(ctx) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.ring;
  ctx.fillRect(GX - RING, GY - RING, N * CELL + 2 * RING, N * CELL + 2 * RING);
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      ctx.fillStyle = (r + c) % 2 ? C.cell2 : C.cell;
      ctx.fillRect(GX + c * CELL, GY + r * CELL, CELL, CELL);
    }
  }
  ctx.strokeStyle = C.ringLine;
  ctx.lineWidth = 2;
  ctx.strokeRect(GX, GY, N * CELL, N * CELL);
}

// Flèche rouge clignotante dans la bordure, côté entrée, pointant vers la grille.
function drawWarning(ctx, th, now) {
  if (Math.sin(now * 30) < -0.3) return; // clignote
  const [x, y] = at(th, th.dir > 0 ? -RING / CELL / 2 : N + RING / CELL / 2);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleOf(th));
  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(0, -13);
  ctx.lineTo(0, -6);
  ctx.lineTo(-14, -6);
  ctx.lineTo(-14, 6);
  ctx.lineTo(0, 6);
  ctx.lineTo(0, 13);
  ctx.fill();
  ctx.restore();
  if (th.kind === 'laser') {
    // Ligne de visée en pointillés : on sait exactement où ça va tomber.
    const [x0, y0] = at(th, 0), [x1, y1] = at(th, N);
    ctx.strokeStyle = C.red;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawRock(ctx, th, iron) {
  const [x, y] = at(th, pos(th));
  const r = KINDS[th.kind].r * CELL;
  ctx.save();
  ctx.translate(x, y);
  if (iron) {
    // Traînée de vitesse derrière le boulet
    ctx.rotate(angleOf(th));
    ctx.fillStyle = 'rgb(58 61 70 / .25)';
    ctx.fillRect(-r * 4, -r * 0.7, r * 4, r * 1.4);
    ctx.fillStyle = C.iron;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgb(255 255 255 / .35)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.35, r * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.rotate(pos(th) * 2 * th.dir); // il roule
    ctx.fillStyle = C.rock;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.rockDark;
    for (const [a, d, s] of [[0, 0.5, 0.25], [2.1, 0.45, 0.2], [4.2, 0.55, 0.18], [1, 0.1, 0.15]]) {
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * d, Math.sin(a) * r * d, r * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawLaser(ctx, th) {
  const e = active(th);
  const fade = 1 - e / (KINDS.laser.life / th.mul);
  const [x0, y0] = at(th, -RING / CELL), [x1, y1] = at(th, N + RING / CELL);
  ctx.lineCap = 'butt';
  for (const [w, color] of [[CELL * 0.9, C.yellow], [CELL * 0.45, '#ffffff']]) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = fade;
    ctx.lineWidth = w * (0.6 + fade * 0.4);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawMissile(ctx, th) {
  const p = pos(th);
  ctx.fillStyle = C.smoke;
  for (let i = 1; i <= 5; i++) {
    const [sx, sy] = at(th, p - th.dir * i * 0.35);
    ctx.globalAlpha = 0.5 - i * 0.08;
    ctx.beginPath();
    ctx.arc(sx, sy, 5 + i * 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const [x, y] = at(th, p);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleOf(th));
  ctx.fillStyle = C.ink; // contour : le corps clair reste visible sur les cases blanches
  ctx.fillRect(-20, -8, 30, 16);
  ctx.fillStyle = '#dcdcdc';
  ctx.fillRect(-18, -6, 26, 12);
  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.moveTo(8, -6);
  ctx.lineTo(20, 0);
  ctx.lineTo(8, 6);
  ctx.fill();
  ctx.fillRect(-4, -6, 4, 12);
  ctx.fillRect(-20, -10, 6, 20); // ailerons
  ctx.restore();
}

function drawPillar(ctx, th) {
  const ext = pillarExt(th);
  const start = th.dir > 0 ? -RING / CELL : N + RING / CELL;
  const end = th.dir > 0 ? ext : N - ext;
  const [x0, y0] = at(th, start), [x1, y1] = at(th, end);
  const half = CELL * 0.45;
  const x = Math.min(x0, x1) - (th.axis === 'col' ? half : 0), y = Math.min(y0, y1) - (th.axis === 'row' ? half : 0);
  const w = th.axis === 'row' ? Math.abs(x1 - x0) : half * 2, h = th.axis === 'row' ? half * 2 : Math.abs(y1 - y0);
  ctx.fillStyle = C.iron;
  ctx.fillRect(x, y, w, h);
  // Bagues métalliques
  ctx.fillStyle = '#5a5e6b';
  for (let a = 0.5; a < Math.abs(end - start); a += 1) {
    const [bx, by] = at(th, start + th.dir * a);
    if (th.axis === 'row') ctx.fillRect(bx - 3, y, 6, h);
    else ctx.fillRect(x, by - 3, w, 6);
  }
}

function drawGunner(ctx, th, now) {
  const e = active(th);
  if (e > 0.6) return; // repart après le tir
  const [x, y] = at(th, th.dir > 0 ? -RING / CELL / 2 : N + RING / CELL / 2);
  drawStickman(ctx, { x, y: y + 13, h: 26, pose: e < 0 ? 'idle' : 'squash', t: now, flip: th.dir < 0, color: C.ink, ink: C.fg });
  if (e >= 0 && e < 0.5) {
    const [bx, by] = at(th, pos(th));
    ctx.fillStyle = C.ink;
    ctx.strokeStyle = C.yellow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}

export function drawThreat(ctx, th, now) {
  if (active(th) < 0) {
    drawWarning(ctx, th, now);
    if (th.kind === 'gunner') drawGunner(ctx, th, now);
    return;
  }
  if (th.kind === 'rock' || th.kind === 'cannon') drawRock(ctx, th, th.kind === 'cannon');
  else if (th.kind === 'laser') drawLaser(ctx, th);
  else if (th.kind === 'missile') drawMissile(ctx, th);
  else if (th.kind === 'pillar') drawPillar(ctx, th);
  else drawGunner(ctx, th, now);
}

// Panneaux latéraux : score à gauche, niveau et vagues à droite.
export function drawHud(ctx, score, label, level, wave) {
  const lx = GX / 2 - 10, rx = W - GX / 2 + 10;
  ctx.fillStyle = C.fg;
  ctx.textAlign = 'center';
  ctx.font = '900 56px system-ui, sans-serif';
  ctx.fillText(score, lx, H / 2 + 10);
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.globalAlpha = 0.6;
  ctx.fillText('VAGUES', lx, H / 2 + 32);
  ctx.fillText(`NIVEAU ${level + 1}`, rx, H / 2 - 22);
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.yellow;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(label, rx, H / 2);
  // Une pastille par vague : pleine = passée
  for (let i = 0; i < WAVES; i++) {
    ctx.fillStyle = i < wave ? C.yellow : 'rgb(255 255 255 / .2)';
    ctx.beginPath();
    ctx.arc(rx + (i - (WAVES - 1) / 2) * 14, H / 2 + 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
