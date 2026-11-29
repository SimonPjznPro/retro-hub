import { KINDS, N, pillarExt } from './threats.js';
import { drawStickman } from '../../core/stickman.js';
import { CELL, C, at } from './draw.js';

// Animations de mort de Mr. Ouch, une par menace :
//  rock    écrasé à plat sous le rocher
//  cannon  emporté par le boulet, ses jambes restent sur place
//  laser   grillé sur place, puis s'effondre en cendres
//  missile explose (boule de feu, morceaux de stickman, trace de brûlé)
//  pillar  écrasé : sang au sol et sur le bout du pilier
//  gunner  touché par balle, projeté et tombe au sol
// Trois couches : 'floor' (au sol, sous tout), 'body' (le stickman), 'top' (au-dessus des menaces).
const H = 34, HIP = H * 24 / 60; // taille du stickman, hauteur des hanches
const BLOOD = '#7d0a12';
export const DEATH_TIME = { rock: 1.3, cannon: 1.4, laser: 1.9, missile: 1.6, pillar: 1.6, gunner: 1.6 };

// x, y : pieds du stickman ; th : la menace qui l'a tué.
export function startDeath(th, x, y, flip, rand = Math.random) {
  const d = { kind: th.kind, th, x, y, flip, a: 0, parts: [], gibs: [], stains: [] };
  const [ux, uy] = th.axis === 'row' ? [th.dir, 0] : [0, th.dir]; // sens de la menace
  d.ux = ux;
  d.uy = uy;
  const spray = (n, x0, y0, speed, color, opts = {}) => {
    for (let i = 0; i < n; i++) {
      const an = rand() * Math.PI * 2, v = speed * (0.3 + rand() * 0.7);
      d.parts.push({ x: x0, y: y0, vx: Math.cos(an) * v + (opts.push ?? 0) * ux, vy: Math.sin(an) * v + (opts.push ?? 0) * uy,
        life: opts.life ?? 0.6, max: opts.life ?? 0.6, size: opts.size ?? 2, color, g: opts.g ?? 0, drag: opts.drag ?? 3, delay: opts.delay ?? 0 });
    }
  };
  // Tache irrégulière (plusieurs disques), qui s'étale en grow secondes.
  const stain = (sx, sy, r, color, grow = 0.4, n = 7) => d.stains.push({
    color, grow, blobs: Array.from({ length: n }, (_, i) => [
      sx + (i ? (rand() - 0.5) * r * 1.6 : 0), sy + (i ? (rand() - 0.5) * r * 0.9 : 0), r * (i ? 0.25 + rand() * 0.35 : 0.7)]),
  });

  if (d.kind === 'rock') {
    spray(14, x, y - 2, 70, 'rgba(150,120,80,.7)', { size: 3, life: 0.7 });
  } else if (d.kind === 'cannon') {
    const v = KINDS.cannon.speed * th.mul * CELL;
    d.torso = { x: 0, y: 0, vx: ux * v, vy: uy * v, rot: 0 };
    spray(16, x, y - HIP, 90, BLOOD, { push: v * 0.3, life: 0.5, size: 2.2 });
    stain(x, y, 9, BLOOD, 0.5);
  } else if (d.kind === 'laser') {
    // Cendres : chaque grain part d'un point du corps et retombe en tas aux pieds.
    for (let i = 0; i < 70; i++) {
      const hy = rand() * H;
      d.parts.push({ x: x + (rand() - 0.5) * (hy > H - 12 ? 12 : 6), y: y - hy, vx: (rand() - 0.5) * 30, vy: -10 - rand() * 20,
        life: 1.4, max: 1.4, size: 1.5 + rand() * 1.5, color: rand() < 0.15 ? '#ff8a2a' : `hsl(0,0%,${18 + rand() * 30}%)`,
        g: 0.6, drag: 2, delay: 0.35 + (hy / H) * 0.5, floor: y - rand() * 3 });
    }
    stain(x, y + 1, 10, 'rgba(25,22,20,.7)', 0.2);
    d.ash = true;
  } else if (d.kind === 'missile') {
    for (const [len, w, head] of [[10, 3, true], [12, 3], [8, 2.5], [8, 2.5], [9, 2.5], [9, 2.5]]) {
      const an = rand() * Math.PI * 2, v = 120 + rand() * 160;
      d.gibs.push({ x, y: y - H / 2, vx: Math.cos(an) * v, vy: Math.sin(an) * v, rot: rand() * 6, vrot: (rand() - 0.5) * 30, len, w, head });
    }
    spray(30, x, y - H / 2, 220, '#ffcf4a', { size: 2, life: 0.4, drag: 4 });
    spray(10, x, y - H / 2, 60, 'rgba(70,70,70,.5)', { size: 9, life: 1.2, drag: 2, delay: 0.1 });
    stain(x, y - 6, 22, 'rgba(20,16,12,.7)', 0.15, 9);
  } else if (d.kind === 'pillar') {
    spray(24, x, y - 8, 140, BLOOD, { push: -60, life: 0.45, size: 2.4 });
    stain(x, y - 4, 20, BLOOD, 0.25, 12);
    d.smear = Array.from({ length: 6 }, () => [(rand() - 0.5) * CELL * 0.8, rand() * 6, 2 + rand() * 4]);
  } else if (d.kind === 'gunner') {
    spray(12, x, y - H * 0.65, 110, BLOOD, { push: 140, life: 0.35, size: 2 });
    d.fall = th.axis === 'row' ? th.dir : flip ? -1 : 1; // tombe dans le sens du tir (ou de côté)
    stain(x + ux * 14 + d.fall * 12 * (th.axis === 'col'), y + uy * 14, 11, BLOOD, 1.2);
  }
  return d;
}

export function updateDeath(d, dt) {
  d.a += dt;
  for (const p of d.parts) {
    if ((p.delay -= dt) > 0) continue;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 400 * p.g * dt;
    if (p.floor != null && p.y > p.floor) (p.y = p.floor), (p.vx = p.vy = 0), (p.life = Math.max(p.life, 0.5)); // cendre posée
    else p.life -= dt;
    const k = Math.max(0, 1 - p.drag * dt);
    p.vx *= k;
    p.vy *= k;
  }
  d.parts = d.parts.filter((p) => p.life > 0);
  for (const g of d.gibs) {
    const k = Math.max(0, 1 - 5 * dt); // ils glissent au sol et s'arrêtent
    g.x += g.vx * dt;
    g.y += g.vy * dt;
    g.vx *= k;
    g.vy *= k;
    g.rot += g.vrot * dt;
    g.vrot *= k;
  }
  if (d.torso) {
    const t = d.torso;
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    t.rot += dt * 9 * (d.ux || d.uy);
  }
}

const man = (d, extra) => ({ x: d.x, y: d.y, h: H, t: d.a, flip: d.flip, color: C.ink, ...extra });

export function drawDeath(ctx, d, layer, all) {
  const a = d.a;
  if (layer === 'floor') {
    for (const s of d.stains) {
      const k = Math.min(1, a / s.grow);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      for (const [bx, by, r] of s.blobs) {
        ctx.moveTo(bx + r * k, by);
        ctx.ellipse(bx, by, r * k, r * k * 0.6, 0, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    if (d.kind === 'cannon') clipped(ctx, d.y - HIP, 1, () => drawStickman(ctx, man(d, { pose: 'idle', t: 0 }))); // les jambes
    for (const g of d.gibs) gib(ctx, g);
    return;
  }

  if (layer === 'body') {
    if (d.kind === 'rock') {
      const sq = a < 0.06 ? 1 - a / 0.06 * 0.7 : 0.3; // aplati d'un coup
      drawStickman(ctx, man(d, { pose: 'dead', squash: sq }));
    } else if (d.kind === 'pillar') {
      drawStickman(ctx, man(d, { pose: 'dead', squash: 0.25 }));
    } else if (d.kind === 'laser') {
      // Grillé : noircit, rougeoie, puis disparaît en cendres (de la tête aux pieds).
      const burn = Math.min(1, a / 0.25), gone = Math.max(0, (a - 0.35) / 0.6);
      if (gone < 1) {
        ctx.save();
        ctx.shadowColor = '#ff6a00';
        ctx.shadowBlur = 12 * (1 - gone);
        ctx.beginPath();
        ctx.rect(d.x - 30, d.y - H - 10 + gone * (H + 12), 60, H + 20); // la partie déjà en cendres disparaît
        ctx.clip();
        drawStickman(ctx, man(d, { pose: 'panic', t: 0.1, color: `rgb(${22 + 60 * (1 - burn)},${18 + 20 * (1 - burn)},16)` }));
        ctx.restore();
      }
    } else if (d.kind === 'gunner') {
      // Projeté de quelques pixels puis bascule au sol.
      const push = Math.min(1, a / 0.15) * 7, fall = Math.min(1, Math.max(0, (a - 0.08) / 0.35));
      ctx.save();
      ctx.translate(d.x + d.ux * push, d.y + d.uy * push);
      ctx.rotate(d.fall * (Math.PI / 2) * fall * fall);
      drawStickman(ctx, man(d, { x: 0, y: 0, pose: fall < 1 ? 'panic' : 'dead', t: 0.2 }));
      ctx.restore();
    }
    // missile : plus de corps (en morceaux) ; boulet : le buste est dessiné en 'top'
    return;
  }

  // layer === 'top'
  if (d.kind === 'cannon') {
    const t = d.torso;
    ctx.save();
    ctx.translate(d.x + t.x, d.y - HIP + t.y);
    ctx.rotate(t.rot);
    ctx.translate(-d.x, -(d.y - HIP));
    clipped(ctx, d.y - HIP, -1, () => drawStickman(ctx, man(d, { pose: 'jump' })));
    ctx.restore();
  } else if (d.kind === 'missile') {
    const k = a / 0.45;
    if (k < 1) {
      const r = 12 + 34 * Math.sqrt(k), cx = d.x, cy = d.y - H / 2;
      const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(255,255,230,${1 - k})`);
      g.addColorStop(0.35, `rgba(255,200,60,${1 - k})`);
      g.addColorStop(0.7, `rgba(255,90,10,${0.8 * (1 - k)})`);
      g.addColorStop(1, 'rgba(120,20,0,0)');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = g;
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
      ctx.restore();
    }
  } else if (d.kind === 'pillar' && all.includes(d.th)) {
    // Sang sur le bout du pilier (il le garde en rentrant)
    const th = d.th, ext = pillarExt(th, all);
    const [tx, ty] = at(th, th.dir > 0 ? ext : N - ext);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(th.axis === 'row' ? (th.dir > 0 ? 0 : Math.PI) : th.dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    ctx.fillStyle = BLOOD;
    ctx.globalAlpha = 0.85;
    for (const [off, depth, r] of d.smear) {
      ctx.beginPath();
      ctx.ellipse(-depth, off, r * 0.8, r, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-3, -CELL * 0.4, 3, CELL * 0.8);
    ctx.restore();
  }
  for (const p of d.parts) {
    if (p.delay > 0) continue;
    ctx.globalAlpha = Math.min(1, p.life / p.max * 2);
    ctx.fillStyle = p.color;
    if (p.size < 4) ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); // grains, gouttes
    else (ctx.beginPath(), ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2), ctx.fill()); // fumée
  }
  ctx.globalAlpha = 1;
}

// Dessine draw() seulement sous (side = 1) ou au-dessus (side = -1) de la ligne y.
function clipped(ctx, y, side, draw) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(-1e4, side > 0 ? y : y - 1e4, 2e4, 1e4);
  ctx.clip();
  draw();
  ctx.restore();
}

// Morceau de stickman (membre, ou tête au bout) éjecté par l'explosion.
function gib(ctx, g) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(g.rot);
  ctx.strokeStyle = ctx.fillStyle = C.ink;
  ctx.lineWidth = g.w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-g.len / 2, 0);
  ctx.lineTo(g.len / 2, 0);
  ctx.stroke();
  if (g.head) {
    ctx.beginPath();
    ctx.arc(g.len / 2 + 5, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = BLOOD;
  ctx.beginPath();
  ctx.arc(-g.len / 2, 0, g.w * 0.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
