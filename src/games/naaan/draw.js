import { W, H, GROUND, BUTTON_X, SPIKES_X, HAZ, age, zone } from './hazards.js';
import { loadImages, ok, pattern } from '../../core/images.js';

// Dessin de Mr. Nope : DA réaliste (usine sombre, textures, lampes) et effets visuels soignés
// (électricité ramifiée et lumineuse, éclairs de lumière, étincelles). Le stickman reste simple.
// Textures dans ./img (voir img/LISEZMOI.md pour les remplacer).
export const HUD = 44;
export const C = { ink: '#0b0b12', fg: '#f4f4f8', red: '#ff3b4f', man: '#eef0f4', spark: '#9ff3ff', goo: '#b5c934', blood: '#7d0a12' };
const FONT = 'Archivo, system-ui, sans-serif';
export const hue = (level) => (200 + level * 47) % 360; // teinte des lampes, change à chaque niveau

const tex = (f) => new URL(`./img/${f}`, import.meta.url).href;
const { img, ready } = loadImages({
  fond: tex('fond.jpg'), tapis: tex('tapis.jpg'), socle: tex('socle.jpg'), pics: tex('pics.png'),
  machine: tex('machine.png'), bouton: tex('bouton.png'), bestiole: tex('bestiole.png'),
});
export { ready };

// Machine du bouton (boîtier 48 x 56 à l'écran, bouton 16 x 24 sur sa face droite)
const MX = BUTTON_X - 34, MY = GROUND - 56, MW = 48, MH = 56;
const LAMPS = [180, 430];

// Lumière additive douce (r : rayon, a : intensité).
export function glowAt(ctx, x, y, r, color, a = 1) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

export function drawBackground(ctx, level) {
  if (ok(img.fond)) ctx.drawImage(img.fond, 0, 0, W, H);
  else (ctx.fillStyle = '#1c1e23'), ctx.fillRect(0, 0, W, H);
  // Lampes suspendues et leur cône de lumière
  const h = hue(level);
  for (const lx of LAMPS) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createLinearGradient(0, HUD, 0, GROUND);
    g.addColorStop(0, `hsla(${h},60%,70%,.22)`);
    g.addColorStop(1, `hsla(${h},60%,60%,.04)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(lx - 10, HUD + 14);
    ctx.lineTo(lx + 10, HUD + 14);
    ctx.lineTo(lx + 110, GROUND);
    ctx.lineTo(lx - 110, GROUND);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#16171b';
    ctx.fillRect(lx - 1, HUD, 2, 8);
    ctx.beginPath();
    ctx.moveTo(lx - 14, HUD + 16);
    ctx.lineTo(lx - 6, HUD + 7);
    ctx.lineTo(lx + 6, HUD + 7);
    ctx.lineTo(lx + 14, HUD + 16);
    ctx.fill();
    glowAt(ctx, lx, HUD + 16, 26, `hsla(${h},80%,85%,.9)`, 0.8);
    glowAt(ctx, lx, GROUND, 120, `hsla(${h},60%,60%,.25)`, 0.7); // flaque de lumière sur le tapis
  }
}

export function drawBelt(ctx, offset) {
  ctx.fillStyle = ok(img.tapis) ? pattern(ctx, img.tapis, 0.5, offset, GROUND) : '#26282c';
  ctx.fillRect(0, GROUND, W, 26);
  ctx.fillStyle = ok(img.socle) ? pattern(ctx, img.socle, 0.5, 0, GROUND + 26) : '#2a2d33';
  ctx.fillRect(0, GROUND + 26, W, H - GROUND - 26);
  // Ombre sous le rebord du tapis
  const g = ctx.createLinearGradient(0, GROUND + 26, 0, GROUND + 36);
  g.addColorStop(0, 'rgba(0,0,0,.6)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, GROUND + 26, W, 10);
}

// Câble du bouton jusqu'à la jauge ; quand on appuie, des impulsions lumineuses y montent.
function drawCable(ctx, pressing, t) {
  const pts = [[MX + 14, MY], [MX + 14, HUD + 30], [MX + 40, HUD + 14], [150, HUD + 14], [150, HUD - 6]];
  const path = () => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#0c0d10';
  ctx.lineWidth = 5;
  path();
  ctx.stroke();
  if (!pressing) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = C.spark;
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 22]);
  ctx.lineDashOffset = t * 220;
  path();
  ctx.stroke();
  ctx.restore();
}

export function drawButton(ctx, pressing, t) {
  drawCable(ctx, pressing, t);
  if (ok(img.machine)) ctx.drawImage(img.machine, MX, MY, MW, MH);
  else (ctx.fillStyle = '#4a4f60'), ctx.fillRect(MX, MY, MW, MH);
  const push = pressing ? 4 : 0;
  if (ok(img.bouton)) ctx.drawImage(img.bouton, MX + MW - push, MY + 16, 16, 24);
  else (ctx.fillStyle = C.red), ctx.fillRect(MX + MW - push, MY + 18, 10, 20);
  // Voyant qui clignote quand on appuie
  if (pressing) {
    glowAt(ctx, MX + MW + 8, MY + 28, 40, 'rgba(160,240,255,.8)', 0.6 + Math.random() * 0.3);
    bolt(ctx, MX + MW + 6, MY + 20, MX + 10, MY - 2, t, { width: 1.5, amp: 5, branches: 0 });
  }
}

export function drawSpikes(ctx) {
  const x = SPIKES_X - 16, w = W - x;
  if (ok(img.pics)) ctx.drawImage(img.pics, x, HUD, w, GROUND - HUD);
  else (ctx.fillStyle = '#4a4f60'), ctx.fillRect(SPIKES_X, HUD, W - SPIKES_X, GROUND - HUD);
}

// Éclair ramifié entre deux points, avec halo (change à chaque image : t sert de graine).
export function bolt(ctx, x0, y0, x1, y1, t, { width = 2.5, amp = 10, branches = 2, color = C.spark } = {}) {
  let s = Math.floor(t * 60) * 7919 + Math.round(x0 * 13 + y0 * 7);
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const segs = [];
  const zig = (ax, ay, bx, by, n, a) => {
    const pts = [[ax, ay]];
    const nx = -(by - ay), ny = bx - ax, len = Math.hypot(nx, ny) || 1;
    for (let i = 1; i < n; i++) {
      const k = i / n, off = (rnd() - 0.5) * 2 * a;
      pts.push([ax + (bx - ax) * k + (nx / len) * off, ay + (by - ay) * k + (ny / len) * off]);
    }
    pts.push([bx, by]);
    return pts;
  };
  const main = zig(x0, y0, x1, y1, 9, amp);
  segs.push([main, width]);
  for (let b = 0; b < branches; b++) {
    const [sx, sy] = main[1 + Math.floor(rnd() * 6)];
    const an = Math.atan2(y1 - y0, x1 - x0) + (rnd() - 0.5) * 2.2, l = Math.hypot(x1 - x0, y1 - y0) * (0.2 + rnd() * 0.25);
    segs.push([zig(sx, sy, sx + Math.cos(an) * l, sy + Math.sin(an) * l, 5, amp * 0.6), width * 0.6]);
  }
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const [lw, a, col] of [[6, 0.15, color], [2.5, 0.45, color], [1, 1, '#ffffff']]) {
    ctx.strokeStyle = col;
    ctx.globalAlpha = a;
    for (const [pts, w] of segs) {
      ctx.lineWidth = w * lw;
      ctx.beginPath();
      pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Bestiole : sprite + ailes translucides qui battent.
export function drawBug(ctx, x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const flap = Math.abs(Math.sin(t * 40));
  ctx.fillStyle = 'rgba(220,235,255,.45)';
  ctx.beginPath();
  ctx.ellipse(-4, -9, 4, 7 + flap * 3, -0.5 - flap * 0.4, 0, Math.PI * 2);
  ctx.ellipse(4, -9, 4, 7 + flap * 3, 0.5 + flap * 0.4, 0, Math.PI * 2);
  ctx.fill();
  if (ok(img.bestiole)) ctx.drawImage(img.bestiole, -12, -12, 24, 24);
  else (ctx.fillStyle = '#8a4f17'), ctx.beginPath(), ctx.ellipse(0, 0, 8, 10, 0, 0, Math.PI * 2), ctx.fill();
  ctx.restore();
}

export function drawHazard(ctx, h, t) {
  const e = age(h), [a, b] = zone(h);
  if (h.kind === 'bug') {
    if (h.t < 0) return;
    const p = Math.min(1, h.t / HAZ.bug.warn);
    if (e < 0) {
      // Ombre qui se resserre + cible rouge sur le tapis : indique où ça va tomber
      ctx.fillStyle = `rgba(0,0,0,${0.2 + p * 0.45})`;
      ctx.beginPath();
      ctx.ellipse(h.x, GROUND + 3, 22 - p * 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(255,59,79,${0.3 + p * 0.6})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(h.x, GROUND + 3, 6 + (1 - p) * 14, 2.5 + (1 - p) * 2, 0, 0, Math.PI * 2);
      ctx.stroke();
      drawBug(ctx, h.x, HUD + (GROUND - 12 - HUD) * p * p, t);
    } else {
      // Écrabouillée : tache de jus sur le tapis
      ctx.fillStyle = C.goo;
      ctx.globalAlpha = Math.max(0, 1 - e * 2.5);
      ctx.beginPath();
      ctx.ellipse(h.x, GROUND + 3, 14 + e * 20, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
  } else if (h.kind === 'arc') {
    if (h.t < 0) return;
    if (e < 0) {
      // Le bouton crépite de plus en plus, une lumière d'alarme orange balaie la zone
      const p = 1 + e / HAZ.arc.warn;
      glowAt(ctx, (a + b) / 2, GROUND - 10, 90, 'rgba(255,150,30,.6)', 0.25 + 0.35 * Math.abs(Math.sin(t * 14)));
      if (Math.random() < 0.25 + p * 0.6) bolt(ctx, MX + MW, MY + 10 + Math.random() * 30, MX + MW + 12 + Math.random() * 30 * p, MY + Math.random() * 50, t, { width: 1.2, amp: 4, branches: 0 });
    } else if (e < HAZ.arc.active) {
      glowAt(ctx, (a + b) / 2, GROUND - 30, 150, 'rgba(140,230,255,.9)', 0.55 + Math.random() * 0.3);
      for (let i = 0; i < 4; i++) bolt(ctx, MX + MW, MY + 8 + i * 12, a + 20 + ((i * 37 + Math.floor(t * 30) * 11) % (b - a - 20)), GROUND, t + i, { amp: 12 });
    }
  } else if (h.kind === 'floor') {
    if (h.t < 0) return;
    if (e < 0) {
      // La portion du tapis chauffe : lueur orange qui pulse
      const p = 1 + e / HAZ.floor.warn;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, GROUND - 14, 0, GROUND + 26);
      g.addColorStop(0, 'rgba(255,120,20,0)');
      g.addColorStop(1, `rgba(255,120,20,${(0.25 + p * 0.45) * (0.7 + 0.3 * Math.sin(t * 20))})`);
      ctx.fillStyle = g;
      ctx.fillRect(a, GROUND - 14, b - a, 40);
      ctx.restore();
    } else if (e < HAZ.floor.active) {
      glowAt(ctx, (a + b) / 2, GROUND, 90, 'rgba(140,230,255,.9)', 0.5 + Math.random() * 0.3);
      for (let x = a + 8; x < b; x += 22) bolt(ctx, x, GROUND + 4, x + (Math.random() - 0.5) * 16, GROUND - 40 - Math.random() * 25, t + x, { amp: 6, branches: 1 });
    }
  }
}

export function drawHud(ctx, level, gauge, t) {
  ctx.fillStyle = 'rgba(8,9,12,.75)';
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = 'rgba(255,255,255,.08)';
  ctx.fillRect(0, HUD - 1, W, 1);
  ctx.fillStyle = C.fg;
  ctx.font = `900 18px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`NIVEAU ${level + 1}`, 14, 29);
  // Jauge d'électricité : tube de verre qui se remplit d'énergie
  const x = 150, w = 400, y = 14, h = 16, fill = w * Math.min(1, gauge);
  ctx.fillStyle = '#0a0b0e';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#16181d';
  ctx.fillRect(x, y, w, h);
  if (fill > 0) {
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, '#e8fdff');
    g.addColorStop(0.4, `hsl(${hue(level)} 100% 62%)`);
    g.addColorStop(1, `hsl(${hue(level)} 100% 30%)`);
    ctx.fillStyle = g;
    ctx.fillRect(x, y, fill, h);
    glowAt(ctx, x + fill, y + h / 2, 22, 'rgba(200,250,255,.9)', 0.7);
    ctx.save(); // reflets qui courent dans la jauge
    ctx.beginPath();
    ctx.rect(x, y, fill, h);
    ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.25)';
    for (let k = ((t * 120) % 40) - 40; k < fill; k += 40) ctx.fillRect(x + k, y, 8, h);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(x, y + 2, w, 3); // reflet du verre
  ctx.strokeStyle = '#5d626c';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);
}
