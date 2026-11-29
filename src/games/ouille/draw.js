import { N, KINDS, WAVES, active, pos, pillarExt } from './threats.js';
import { drawStickman } from '../../core/stickman.js';
import { loadImages, ok, pattern } from '../../core/images.js';

// Dessin de Mr. Ouch : DA semi-réaliste (textures, ombres portées, lumière) autour d'un
// stickman tout simple. Les textures sont dans ./img (voir img/LISEZMOI.md pour les remplacer).
export const W = 640, H = 360;
export const CELL = 44;
export const GX = (W - N * CELL) / 2, GY = (H - N * CELL) / 2; // coin haut-gauche de la grille
const RING = 34; // bordure où apparaissent les alertes
export const C = {
  bg: '#1b1d23', ink: '#16161d', red: '#ff3b4f', yellow: '#ffd23f', fg: '#f4f4f8', smoke: '#d8d8d8',
};
const FONT = 'Archivo, system-ui, sans-serif';

const tex = (f) => new URL(`./img/${f}`, import.meta.url).href;
const { img, ready } = loadImages({
  fond: tex('fond.jpg'), sol: tex('sol.jpg'), bordure: tex('bordure.jpg'), pilier: tex('pilier.jpg'),
  rocher: tex('rocher.png'), boulet: tex('boulet.png'), missile: tex('missile.png'),
});
export { ready };

// Centre (x, y) d'un point d'une ligne : a = position le long (cases), th.axis / th.index.
export function at(th, a) {
  const along = a * CELL, across = (th.index + 0.5) * CELL;
  return th.axis === 'row' ? [GX + along, GY + across] : [GX + across, GY + along];
}
const angleOf = (th) => (th.axis === 'row' ? (th.dir > 0 ? 0 : Math.PI) : th.dir > 0 ? Math.PI / 2 : -Math.PI / 2);

// Ombre portée douce au sol (lumière venant d'en haut à gauche).
export function drawShadow(ctx, x, y, rx, ry = rx * 0.6, a = 0.35) {
  ctx.save();
  ctx.translate(x + rx * 0.25, y + rx * 0.35);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(0,0,0,${a})`);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
}

export function drawBoard(ctx) {
  const size = N * CELL;
  if (ok(img.fond)) ctx.drawImage(img.fond, 0, 0, W, H);
  else (ctx.fillStyle = C.bg), ctx.fillRect(0, 0, W, H);
  // Ombre du plateau sur le fond
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fillRect(GX - RING + 8, GY - RING + 10, size + 2 * RING, size + 2 * RING);
  // Bordure en acier
  ctx.fillStyle = ok(img.bordure) ? pattern(ctx, img.bordure, 0.35, GX - RING, GY - RING) : '#6d7078';
  ctx.fillRect(GX - RING, GY - RING, size + 2 * RING, size + 2 * RING);
  bevel(ctx, GX - RING, GY - RING, size + 2 * RING, 3, 0.35);
  // Sol en dalles : 1 dalle de la texture (128 px) = 1 case
  ctx.fillStyle = ok(img.sol) ? pattern(ctx, img.sol, CELL / 128, GX, GY) : '#b9b4a8';
  ctx.fillRect(GX, GY, size, size);
  // Le sol est en creux : ombre intérieure le long des bords haut et gauche
  for (const [x0, y0, x1, y1, x, y, w, h] of [
    [GX, GY, GX, GY + 14, GX, GY, size, 14], [GX, GY, GX + 14, GY, GX, GY, 14, size]]) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, 'rgba(0,0,0,.45)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
  }
  bevel(ctx, GX, GY, size, 2, -0.4);
}

// Liseré clair en haut/gauche, sombre en bas/droite (k < 0 : inversé, pour un creux).
function bevel(ctx, x, y, s, w, k) {
  ctx.fillStyle = k > 0 ? `rgba(255,255,255,${k})` : `rgba(0,0,0,${-k})`;
  ctx.fillRect(x, y, s, w);
  ctx.fillRect(x, y, w, s);
  ctx.fillStyle = k > 0 ? `rgba(0,0,0,${k})` : `rgba(255,255,255,${-k * 0.6})`;
  ctx.fillRect(x, y + s - w, s, w);
  ctx.fillRect(x + s - w, y, w, s);
}

// Flèche d'alerte dans la bordure : tête pleine et queue en stries, dégradé jaune -> rouge.
function drawWarning(ctx, th, now) {
  const [x, y] = at(th, th.dir > 0 ? -RING / CELL / 2 : N + RING / CELL / 2);
  const s = 1 + Math.max(0, Math.sin(now * 18)) * 0.12; // pulse
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleOf(th));
  ctx.scale(s, s);
  const g = ctx.createLinearGradient(-16, 0, 15, 0);
  g.addColorStop(0, 'rgba(255,214,0,0)');
  g.addColorStop(0.3, '#ffb000');
  g.addColorStop(0.6, '#ff4a1c');
  g.addColorStop(1, '#d0061c');
  ctx.beginPath();
  for (let sx = -16; sx < 2; sx += 4.5) ctx.rect(sx, -6, 3, 12); // stries de la queue
  ctx.moveTo(2, -13);
  ctx.lineTo(15, 0);
  ctx.lineTo(2, 13);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,0,0,.55)';
  ctx.lineWidth = 1;
  ctx.stroke();
  // Reflet sur la tête
  ctx.fillStyle = 'rgba(255,255,255,.35)';
  ctx.beginPath();
  ctx.moveTo(3.5, -9.5);
  ctx.lineTo(10, -3);
  ctx.lineTo(3.5, -3);
  ctx.fill();
  ctx.restore();
  if (th.kind === 'laser') {
    // Ligne de visée en pointillés : on sait exactement où ça va tomber.
    const [x0, y0] = at(th, 0), [x1, y1] = at(th, N);
    ctx.strokeStyle = 'rgba(255,59,79,.8)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.lineDashOffset = -now * 40;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawBall(ctx, th, iron) {
  const p = pos(th);
  const [x, y] = at(th, p);
  const r = KINDS[th.kind].r * CELL;
  if (!iron) {
    // Poussière soulevée derrière le rocher
    for (let i = 1; i <= 4; i++) {
      const [sx, sy] = at(th, p - th.dir * (0.3 + i * 0.22));
      const d = r * (0.35 + i * 0.12);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, d);
      g.addColorStop(0, `rgba(130,100,65,${0.6 - i * 0.12})`);
      g.addColorStop(1, 'rgba(130,100,65,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sx - d, sy - d, d * 2, d * 2);
    }
  }
  drawShadow(ctx, x, y, r * 1.1);
  ctx.save();
  // Le rocher ne tourne pas (sa lumière est peinte dans la texture) : il tressaute en roulant.
  ctx.translate(x, y + (iron ? 0 : Math.abs(Math.sin(p * 9)) * -1.5));
  if (iron) {
    // Traînée de vitesse derrière le boulet
    ctx.save();
    ctx.rotate(angleOf(th));
    const g = ctx.createLinearGradient(-r * 5, 0, 0, 0);
    g.addColorStop(0, 'rgba(40,42,48,0)');
    g.addColorStop(1, 'rgba(40,42,48,.45)');
    ctx.fillStyle = g;
    ctx.fillRect(-r * 5, -r * 0.8, r * 5, r * 1.6);
    ctx.restore();
  }
  const im = iron ? img.boulet : img.rocher;
  if (ok(im)) ctx.drawImage(im, -r, -r, r * 2, r * 2);
  else {
    ctx.fillStyle = iron ? '#3a3d46' : '#a8713a';
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLaser(ctx, th, now) {
  const e = active(th);
  const fade = 1 - e / (KINDS.laser.life / th.mul);
  const [x0, y0] = at(th, -RING / CELL), [x1, y1] = at(th, N + RING / CELL);
  const flick = 0.9 + Math.sin(now * 90) * 0.1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'butt';
  for (const [w, color, a] of [[CELL * 1.6, '#ff5a00', 0.25], [CELL * 0.95, '#ff9a1a', 0.7], [CELL * 0.55, '#ffe680', 0.9], [CELL * 0.28, '#ffffff', 1]]) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = fade * a;
    ctx.lineWidth = w * (0.5 + fade * 0.5) * flick;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMissile(ctx, th) {
  const p = pos(th);
  // Fumée qui se dissipe derrière
  for (let i = 1; i <= 6; i++) {
    const [sx, sy] = at(th, p - th.dir * i * 0.32);
    const r = 5 + i * 2.2;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(230,230,230,${0.55 - i * 0.07})`);
    g.addColorStop(1, 'rgba(230,230,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(sx - r, sy - r, r * 2, r * 2);
  }
  const [x, y] = at(th, p);
  drawShadow(ctx, x, y, 18, 8);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angleOf(th));
  // Flamme du réacteur
  const f = ctx.createRadialGradient(-22, 0, 0, -22, 0, 10);
  f.addColorStop(0, '#fff5c0');
  f.addColorStop(0.5, 'rgba(255,140,20,.8)');
  f.addColorStop(1, 'rgba(255,60,0,0)');
  ctx.fillStyle = f;
  ctx.fillRect(-32, -10, 20, 20);
  if (ok(img.missile)) ctx.drawImage(img.missile, -24, -9, 48, 18); // 256 x 96 réduit
  else (ctx.fillStyle = '#ddd'), ctx.fillRect(-24, -6, 48, 12);
  ctx.restore();
}

// Le pilier.jpg n'est pas répété en bloc : sa tête (à gauche dans l'image, jusqu'à PILLAR_HEAD px)
// est dessinée au bout qui avance, puis sa tige (le reste) est répétée jusqu'au mur.
const PILLAR_HEAD = 176;
function drawPillar(ctx, th, all) {
  const start = th.dir > 0 ? -RING / CELL : N + RING / CELL;
  const len = (pillarExt(th, all) + RING / CELL) * CELL;
  const [x0, y0] = at(th, start);
  const half = CELL * 0.45;
  ctx.save();
  ctx.translate(x0, y0);
  const a = angleOf(th);
  ctx.rotate(a);
  // Ombre portée : décalage (4, 6) à l'écran, ramené dans le repère tourné
  ctx.fillStyle = 'rgba(0,0,0,.35)';
  ctx.fillRect(4 * Math.cos(a) + 6 * Math.sin(a), -half + 6 * Math.cos(a) - 4 * Math.sin(a), len, half * 2);
  ctx.beginPath();
  ctx.rect(0, -half, len, half * 2);
  ctx.clip();
  if (ok(img.pilier)) {
    const im = img.pilier, k = (half * 2) / im.naturalHeight, hs = PILLAR_HEAD * (im.naturalHeight / 128);
    const hw = hs * k, rodSrc = im.naturalWidth - hs, rodW = rodSrc * k;
    ctx.translate(len, 0);
    ctx.scale(-1, 1); // repère qui part du bout, vers le mur
    ctx.drawImage(im, 0, 0, hs, im.naturalHeight, 0, -half, hw, half * 2);
    for (let x = hw; x < len; x += rodW) ctx.drawImage(im, hs, 0, rodSrc, im.naturalHeight, x - 0.5, -half, rodW + 1, half * 2);
  } else {
    ctx.fillStyle = '#5a5e6b';
    ctx.fillRect(0, -half, len, half * 2);
  }
  ctx.restore();
}

function drawGunner(ctx, th, now) {
  const e = active(th);
  if (e > 0.6) return; // repart après le tir
  const [x, y] = at(th, th.dir > 0 ? -RING / CELL / 2 : N + RING / CELL / 2);
  drawShadow(ctx, x, y + 11, 9, 4);
  drawStickman(ctx, { x, y: y + 13, h: 26, pose: e < 0 ? 'idle' : 'squash', t: now, flip: th.dir < 0, color: C.ink });
  if (e >= 0 && e < 0.5 && !th.spent) {
    // La balle : un petit éclat noir très rapide, avec un léger flou de mouvement.
    const [bx, by] = at(th, pos(th));
    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(angleOf(th));
    const g = ctx.createLinearGradient(-22, 0, 0, 0);
    g.addColorStop(0, 'rgba(20,20,24,0)');
    g.addColorStop(1, 'rgba(20,20,24,.35)');
    ctx.fillStyle = g;
    ctx.fillRect(-22, -1, 22, 2);
    ctx.fillStyle = '#121215';
    ctx.fillRect(-5, -1.5, 7, 3);
    ctx.restore();
  }
}

// all : toutes les menaces en cours (les piliers se bloquent entre eux).
export function drawThreat(ctx, th, now, all) {
  if (active(th) < 0) {
    drawWarning(ctx, th, now);
    if (th.kind === 'gunner') drawGunner(ctx, th, now);
    return;
  }
  if (th.kind === 'rock' || th.kind === 'cannon') drawBall(ctx, th, th.kind === 'cannon');
  else if (th.kind === 'laser') drawLaser(ctx, th, now);
  else if (th.kind === 'missile') drawMissile(ctx, th);
  else if (th.kind === 'pillar') drawPillar(ctx, th, all);
  else drawGunner(ctx, th, now);
}

// Panneaux latéraux : score à gauche, niveau et vagues à droite.
export function drawHud(ctx, score, label, level, wave) {
  const lx = GX / 2 - 14, rx = W - GX / 2 + 14;
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,.6)';
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = C.fg;
  ctx.font = `900 56px ${FONT}`;
  ctx.fillText(score, lx, H / 2 + 10);
  ctx.font = `800 13px ${FONT}`;
  ctx.globalAlpha = 0.6;
  ctx.fillText('VAGUES', lx, H / 2 + 32);
  ctx.fillText(`NIVEAU ${level + 1}`, rx, H / 2 - 22);
  ctx.globalAlpha = 1;
  ctx.fillStyle = C.yellow;
  ctx.font = `900 16px ${FONT}`;
  ctx.fillText(label, rx, H / 2);
  ctx.shadowColor = 'transparent';
  // Une pastille par vague : pleine = passée
  for (let i = 0; i < WAVES; i++) {
    ctx.fillStyle = i < wave ? C.yellow : 'rgb(255 255 255 / .2)';
    ctx.beginPath();
    ctx.arc(rx + (i - (WAVES - 1) / 2) * 14, H / 2 + 22, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
