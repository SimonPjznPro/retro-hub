import { COLS } from './levels.js';

// Dessin de Mr. Squeeze : DA néon. Fond presque noir, aplats sombres, et des tubes lumineux
// qui soulignent les formes (bords des mâchoires, boutons, HUD). Quasi aucune texture.
export const W = 360, H = 640;
export const CW = W / COLS; // largeur d'une colonne
export const U = 24; // hauteur d'un cran
export const BASE = 400; // ligne de contact des mâchoires fermées (cran 0)
export const HUD = 60; // bandeau du haut
export const BAR = 540; // début de la barre des boutons
export const C = {
  bg: '#05050b', jaw: '#13132b', jaw2: '#171733',
  cyan: '#29f0ff', pink: '#ff2bd6', red: '#ff3355', man: '#f2f6ff', fg: '#f2f6ff',
};
const FONT = 'Archivo, system-ui, sans-serif';

// d = écart entre les mâchoires (0 = fermées).
export const ceilY = (lvl, c, d) => BASE - lvl.ceil[c] * U - d / 2;
export const floorY = (lvl, c, d) => BASE - lvl.floor[c] * U + d / 2;

// Tube néon : halo large et pâle, puis trait vif, puis cœur blanc. path() trace le chemin.
// (Plusieurs traits plutôt que shadowBlur : bien moins coûteux sur les petits téléphones.)
function neon(ctx, path, color, w = 3) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'square';
  for (const [lw, a] of [[w * 5, 0.1], [w * 2.4, 0.28], [w, 1]]) {
    ctx.globalAlpha = a;
    ctx.lineWidth = lw;
    path();
    ctx.stroke();
  }
  ctx.globalAlpha = 0.7;
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = w * 0.35;
  path();
  ctx.stroke();
  ctx.restore();
}

const profile = (ctx, yAt) => () => {
  ctx.beginPath();
  ctx.moveTo(-10, yAt(0));
  for (let c = 0; c < COLS; c++) {
    ctx.lineTo(c * CW, yAt(c));
    ctx.lineTo((c + 1) * CW, yAt(c));
  }
  ctx.lineTo(W + 10, yAt(COLS - 1));
};

export function drawCorridor(ctx) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  // Repères de colonnes à peine visibles
  ctx.fillStyle = 'rgba(41,240,255,.035)';
  for (let c = 1; c < COLS; c++) ctx.fillRect(c * CW - 0.5, 0, 1, BAR);
}

// heat (0..1) : les néons virent au rouge et grésillent quand le temps presse.
export function drawJaws(ctx, lvl, d, heat = 0, t = 0) {
  for (let c = 0; c < COLS; c++) {
    ctx.fillStyle = c % 2 ? C.jaw : C.jaw2;
    const top = ceilY(lvl, c, d), bot = floorY(lvl, c, d);
    if (top > 0) ctx.fillRect(c * CW, 0, CW, top);
    if (bot < BAR) ctx.fillRect(c * CW, bot, CW, BAR - bot);
  }
  // Grésillement : le néon passe au rouge par à-coups, de plus en plus souvent (tout rouge à heat = 1).
  const hot = heat > 0 && Math.sin(t * 43 + Math.sin(t * 7) * 3) < heat * 2 - 1;
  neon(ctx, profile(ctx, (c) => ceilY(lvl, c, d)), hot ? C.red : C.cyan);
  neon(ctx, profile(ctx, (c) => floorY(lvl, c, d)), hot ? C.red : C.pink);
}

// Étincelles du choc (gérées par le jeu, dessinées en mode additif).
export function drawSparks(ctx, sparks) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round';
  for (const s of sparks) {
    ctx.globalAlpha = Math.min(1, s.life * 3);
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x - s.vx * 0.03, s.y - s.vy * 0.03);
    ctx.stroke();
  }
  ctx.restore();
}

// Niveau 1 : flèche vers la cachette.
export function drawHint(ctx, lvl, d) {
  const x = lvl.target * CW + CW / 2, y = ceilY(lvl, lvl.target, d) + lvl.ceil[lvl.target] * U + 16;
  neon(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(x, y + 36);
    ctx.lineTo(x, y);
    ctx.moveTo(x - 11, y + 12);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 11, y + 12);
  }, C.cyan, 2.5);
  ctx.fillStyle = C.cyan;
  ctx.font = `800 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('CACHE-TOI ICI', Math.min(W - 80, Math.max(80, x)), y + 62);
}

export function drawHud(ctx, stage, lives, timeLeft) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = C.fg;
  ctx.font = `900 22px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`NIVEAU ${stage}`, 14, 34);
  // Vies : petites têtes néon
  for (let i = 0; i < 2; i++) {
    neon(ctx, () => {
      ctx.beginPath();
      ctx.arc(196 + i * 26, 26, 7, 0, Math.PI * 2);
    }, i < lives ? C.pink : '#2a2a3a', 2);
  }
  // Jauge de temps : tube qui raccourcit et vire au rouge quand ça devient urgent.
  const color = timeLeft < 0.3 ? C.red : C.cyan, x1 = W * Math.max(0, timeLeft);
  if (x1 > 0) neon(ctx, () => {
    ctx.beginPath();
    ctx.moveTo(0, HUD - 4);
    ctx.lineTo(x1, HUD - 4);
  }, color, 3);
}

export function drawButtons(ctx, pressed) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, BAR, W, H - BAR);
  for (const [dir, x0] of [[-1, 14], [1, W / 2 + 8]]) {
    const on = pressed === dir, w = W / 2 - 22, cx = x0 + w / 2, cy = BAR + 50;
    if (on) {
      ctx.fillStyle = 'rgba(41,240,255,.18)';
      ctx.fillRect(x0, BAR + 14, w, 72);
    }
    neon(ctx, () => {
      ctx.beginPath();
      ctx.rect(x0, BAR + 14, w, 72);
    }, C.cyan, on ? 3 : 1.5);
    neon(ctx, () => {
      ctx.beginPath();
      ctx.moveTo(cx - 12 * dir, cy - 18);
      ctx.lineTo(cx + 12 * dir, cy);
      ctx.lineTo(cx - 12 * dir, cy + 18);
    }, on ? '#ffffff' : C.cyan, 3);
  }
}
