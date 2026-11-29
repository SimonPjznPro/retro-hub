import { COLS } from './levels.js';

// Dessin de M. Coincé : couloir, mâchoires, HUD, boutons, textes qui "pop".
export const W = 360, H = 640;
export const CW = W / COLS; // largeur d'une colonne
export const U = 24; // hauteur d'un cran
export const BASE = 400; // ligne de contact des mâchoires fermées (cran 0)
export const HUD = 60; // bandeau du haut
export const BAR = 540; // début de la barre des boutons
export const C = {
  bg: '#fff1d6', stripe: '#ffe6b8',
  wall: '#2b2b3a', wall2: '#323244', edge: '#ffd23f',
  ink: '#16161d', red: '#ff5d73', fg: '#f4f4f8', button: '#3a3a4f',
};

// d = écart entre les mâchoires (0 = fermées).
export const ceilY = (lvl, c, d) => BASE - lvl.ceil[c] * U - d / 2;
export const floorY = (lvl, c, d) => BASE - lvl.floor[c] * U + d / 2;

function profile(ctx, yAt) {
  ctx.beginPath();
  ctx.moveTo(0, yAt(0));
  for (let c = 0; c < COLS; c++) {
    ctx.lineTo(c * CW, yAt(c));
    ctx.lineTo((c + 1) * CW, yAt(c));
  }
  ctx.stroke();
}

export function drawCorridor(ctx) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = C.stripe;
  ctx.lineWidth = 10;
  ctx.beginPath();
  for (let i = -H; i < W; i += 40) {
    ctx.moveTo(i, H);
    ctx.lineTo(i + H, 0);
  }
  ctx.stroke();
}

export function drawJaws(ctx, lvl, d) {
  for (let c = 0; c < COLS; c++) {
    ctx.fillStyle = c % 2 ? C.wall : C.wall2; // blocs alternés : on lit mieux les colonnes
    const top = ceilY(lvl, c, d), bot = floorY(lvl, c, d);
    if (top > 0) ctx.fillRect(c * CW, 0, CW, top);
    if (bot < BAR) ctx.fillRect(c * CW, bot, CW, BAR - bot);
  }
  ctx.strokeStyle = C.edge;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'miter';
  profile(ctx, (c) => ceilY(lvl, c, d));
  profile(ctx, (c) => floorY(lvl, c, d));
}

// Niveau 1 : flèche vers la cachette.
export function drawHint(ctx, lvl, d) {
  const x = lvl.target * CW + CW / 2, y = ceilY(lvl, lvl.target, d) + lvl.ceil[lvl.target] * U + 16;
  ctx.fillStyle = C.red;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 12, y + 16);
  ctx.lineTo(x - 5, y + 16);
  ctx.lineTo(x - 5, y + 36);
  ctx.lineTo(x + 5, y + 36);
  ctx.lineTo(x + 5, y + 16);
  ctx.lineTo(x + 12, y + 16);
  ctx.fill();
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Cache-toi ici !', Math.min(W - 80, Math.max(80, x)), y + 60);
}

export function drawHud(ctx, stage, lives, timeLeft) {
  ctx.fillStyle = C.wall;
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = C.fg;
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`NIVEAU ${stage}`, 14, 34);
  for (let i = 0; i < lives; i++) {
    ctx.beginPath();
    ctx.arc(180 + i * 24, 27, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  // Jauge de temps : vire au rouge quand ça devient urgent.
  ctx.fillStyle = timeLeft < 0.3 ? C.red : C.edge;
  ctx.fillRect(0, HUD - 6, W * Math.max(0, timeLeft), 6);
}

export function drawButtons(ctx, pressed) {
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, BAR, W, H - BAR);
  for (const [dir, x0] of [[-1, 12], [1, W / 2 + 6]]) {
    const on = pressed === dir, w = W / 2 - 18, cx = x0 + w / 2, cy = BAR + 50;
    ctx.fillStyle = on ? C.edge : C.button;
    ctx.beginPath();
    ctx.roundRect(x0, BAR + 14 + (on ? 3 : 0), w, 72, 16);
    ctx.fill();
    ctx.fillStyle = on ? C.ink : C.fg;
    ctx.beginPath();
    ctx.moveTo(cx - 18 * dir, cy - 20 + (on ? 3 : 0));
    ctx.lineTo(cx + 18 * dir, cy + (on ? 3 : 0));
    ctx.lineTo(cx - 18 * dir, cy + 20 + (on ? 3 : 0));
    ctx.fill();
  }
}

// Texte qui apparaît en grossissant puis s'efface ("OUF !", "AÏE !").
export function drawPop(ctx, pop, now) {
  const age = now - pop.t0;
  if (age > 0.9) return;
  const s = age < 0.12 ? 0.4 + (age / 0.12) * 0.9 : 1.3 - Math.min(0.3, (age - 0.12) * 2);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (0.9 - age) * 5);
  ctx.translate(W / 2, 190);
  ctx.rotate(-0.08);
  ctx.scale(s, s);
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 10;
  ctx.strokeStyle = C.ink;
  ctx.strokeText(pop.text, 0, 0);
  ctx.fillStyle = pop.color;
  ctx.fillText(pop.text, 0, 0);
  ctx.restore();
}
