import { TILE, CRATE } from './map.js';
import { P } from './physics.js';
import { WEAPONS, shoulder } from './combat.js';
import { drawLook, DEFAULT_LOOK } from './look.js';

// Dessin de Doodle Brigade, style "gribouillis sur cahier" : papier quadrillé, décors cernés d'encre.
export const W = 640, H = 360;
// Zoom sur le monde (le HUD et les sticks restent à l'échelle 1) : VW x VH = partie du monde visible.
export const ZOOM = 1.35;
export const VW = W / ZOOM, VH = H / ZOOM;
export const C = {
  paper: '#f7f3e8', grid: '#d6e4f0',
  block: '#d9cfb8', hatch: '#b9ad92', ink: '#1d1d27', grass: '#7bc47f',
  crate: '#e0a95f', crateDark: '#9c6b2f',
  flame: '#ff9f1c', flame2: '#ffd23f', fuel: '#4cc9f0', red: '#ff3b4f', hp: '#80ed99',
};
// Une couleur par soldat (le joueur en encre noire, les autres en couleur)
export const TEAM = ['#1d1d27', '#e63946', '#2a9d8f', '#7b2cbf', '#f4a261', '#3a86ff'];

// cam = coin haut-gauche de la vue, en coordonnées du monde. À appeler sous ctx.scale(ZOOM).
export function drawWorld(ctx, map, cam) {
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, VW, VH);
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = -(cam.x % TILE); x < VW; x += TILE) (ctx.moveTo(x, 0), ctx.lineTo(x, VH));
  for (let y = -(cam.y % TILE); y < VH; y += TILE) (ctx.moveTo(0, y), ctx.lineTo(VW, y));
  ctx.stroke();

  const i0 = Math.floor(cam.x / TILE), i1 = Math.ceil((cam.x + VW) / TILE);
  const j0 = Math.floor(cam.y / TILE), j1 = Math.ceil((cam.y + VH) / TILE);
  const wall = (i, j) => map.tile(i, j) === 1;

  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      const t = map.tile(i, j), x = i * TILE - cam.x, y = j * TILE - cam.y;
      if (t === CRATE) {
        // Caisse : planches + croix, se fissure quand elle est abîmée
        ctx.fillStyle = C.crate;
        ctx.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
        ctx.strokeStyle = C.crateDark;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
        ctx.beginPath();
        ctx.moveTo(x + 3, y + 3);
        ctx.lineTo(x + TILE - 3, y + TILE - 3);
        if (map.hp[j * map.cols + i] < 25) (ctx.moveTo(x + TILE - 4, y + 4), ctx.lineTo(x + 8, y + 12));
        ctx.stroke();
      } else if (t) {
        ctx.fillStyle = C.block;
        ctx.fillRect(x, y, TILE, TILE);
        ctx.strokeStyle = C.hatch;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y + TILE);
        ctx.lineTo(x + TILE, y);
        ctx.stroke();
      }
    }
  }
  // Contours à l'encre des murs, sur les bords exposés ; herbe sur le dessus
  ctx.lineCap = 'round';
  for (let j = j0; j < j1; j++) {
    for (let i = i0; i < i1; i++) {
      if (!wall(i, j)) continue;
      const x = i * TILE - cam.x, y = j * TILE - cam.y;
      if (!map.isSolid(i, j - 1)) {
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
      if (!wall(i, j - 1)) (ctx.moveTo(x, y), ctx.lineTo(x + TILE, y));
      if (!wall(i, j + 1)) (ctx.moveTo(x, y + TILE), ctx.lineTo(x + TILE, y + TILE));
      if (!wall(i - 1, j)) (ctx.moveTo(x, y), ctx.lineTo(x, y + TILE));
      if (!wall(i + 1, j)) (ctx.moveTo(x + TILE, y), ctx.lineTo(x + TILE, y + TILE));
      ctx.stroke();
    }
  }
}

const line = (ctx, x0, y0, x1, y1) => (ctx.moveTo(x0, y0), ctx.lineTo(x1, y1));

// Arme vue de profil, posée le long de la visée : (x, y) = poignée.
function drawGun(ctx, kind, x, y, aim) {
  const len = WEAPONS[kind].len;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(aim);
  if (Math.cos(aim) < 0) ctx.scale(1, -1); // jamais à l'envers
  ctx.fillStyle = C.ink;
  ctx.fillRect(-3, -2.5, len + 3, kind === 'bazooka' ? 6 : 4);
  if (kind === 'bazooka') ctx.fillRect(len - 2, -4, 5, 9);
  if (kind === 'sniper') ctx.fillRect(4, -6, 7, 3); // lunette
  if (kind === 'smg') ctx.fillRect(4, 1, 3, 6); // chargeur
  ctx.fillRect(-1, 0, 3, 5); // crosse / poignée
  ctx.restore();
}

// Soldat : le corps suit le déplacement (p.dir), la tête et les mains suivent la visée (p.aim).
export function drawSoldier(ctx, p, cam, t, color = C.ink, name = null) {
  if (!p.alive) return;
  const x = p.x - cam.x, y = p.y - cam.y;
  const ink = p.hurt > 0 ? C.red : color;
  const hip = y - 13, neck = y - 24, sh = shoulder(p).y - cam.y;
  const lean = Math.max(-0.25, Math.min(0.25, p.vx / 800));
  const nx = x + lean * 11;

  // Jambes : foulée au sol, groupées en l'air
  let a1, a2;
  if (p.onGround && Math.abs(p.vx) > 25) {
    const s = Math.sin(p.x / 9);
    a1 = s * 0.6;
    a2 = -s * 0.6;
  } else if (p.flying) (a1 = 0.08, a2 = -0.08);
  else (a1 = 0.35 * p.dir, a2 = -0.1 * p.dir);
  const foot = (a) => [x + Math.sin(a) * 13, hip + Math.cos(a) * 13];
  const [f1x, f1y] = foot(a1), [f2x, f2y] = foot(a2);
  const ca = Math.cos(p.aim), sa = Math.sin(p.aim);
  const hx = nx + ca * 9, hy = sh + sa * 9; // main sur la poignée
  // Repères pour les pièces de la tenue (look.js)
  const g = {
    hip: { x, y: hip }, neck: { x: nx, y: neck }, sh: { x: nx, y: sh }, hx: nx, hy: neck - 6,
    feet: [[f1x, f1y], [f2x, f2y]], hands: [[hx, hy], [nx + ca * 15, sh + sa * 15]],
    aim: p.aim, dir: p.dir, face: ca < 0 ? -1 : 1, t,
  };
  const look = p.look ?? DEFAULT_LOOK;
  drawLook(ctx, look, 'back', g);

  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.beginPath();
  line(ctx, x, hip, f1x, f1y);
  line(ctx, x, hip, f2x, f2y);
  line(ctx, x, hip, nx, neck);
  ctx.stroke();

  // Bottes + petits jets dessous quand il vole
  for (const [fx, fy] of [[f1x, f1y], [f2x, f2y]]) {
    ctx.fillStyle = '#4b5563';
    ctx.fillRect(fx - 3 + p.dir, fy - 2, 7, 4);
    if (p.flying) {
      const len = 7 + Math.sin(t * 70 + fx) * 3;
      for (const [w, c] of [[3, C.flame], [1.5, C.flame2]]) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(fx - w + p.dir, fy + 2);
        ctx.lineTo(fx + w + p.dir, fy + 2);
        ctx.lineTo(fx + p.dir, fy + 2 + len * (w / 3));
        ctx.fill();
      }
    }
  }

  // Bras et arme : vers la visée
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  line(ctx, nx, sh, hx, hy);
  line(ctx, nx, sh, nx + ca * 15, sh + sa * 15); // seconde main plus loin sur l'arme
  ctx.stroke();
  drawGun(ctx, p.weapon, hx, hy, p.aim);

  // Tête : les yeux regardent la visée
  const hcx = nx, hcy = neck - 6;
  ctx.fillStyle = ink;
  ctx.beginPath();
  ctx.arc(hcx, hcy, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  const ex = hcx + ca * 2.6, ey = hcy + sa * 2.6, px = -sa * 2, py = ca * 2;
  for (const k of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(ex + px * k, ey + py * k, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawLook(ctx, look, 'front', g);

  if (name) {
    ctx.fillStyle = color;
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(name, x, y - 46);
    ctx.fillStyle = 'rgb(0 0 0 / .2)';
    ctx.fillRect(x - 12, y - 42, 24, 3);
    ctx.fillStyle = p.hp > 35 ? C.hp : C.red;
    ctx.fillRect(x - 12, y - 42, (24 * p.hp) / 100, 3);
  }
}

export function drawProjectiles(ctx, world, cam) {
  for (const b of world.bullets) {
    const x = b.x - cam.x, y = b.y - cam.y, sp = Math.hypot(b.vx, b.vy);
    if (b.weapon === 'bazooka') {
      ctx.fillStyle = C.ink;
      ctx.beginPath();
      ctx.arc(x, y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = C.flame;
      ctx.beginPath();
      ctx.arc(x - (b.vx / sp) * 6, y - (b.vy / sp) * 6, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Trait d'encre dans le sens du tir
      ctx.strokeStyle = C.ink;
      ctx.lineWidth = b.weapon === 'sniper' ? 2.5 : 2;
      ctx.beginPath();
      line(ctx, x, y, x - (b.vx / sp) * 8, y - (b.vy / sp) * 8);
      ctx.stroke();
    }
  }
  for (const g of world.grenades) {
    const x = g.x - cam.x, y = g.y - cam.y;
    ctx.fillStyle = '#3f6212';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    if (g.fuse < 0.6 && Math.sin(g.fuse * 40) > 0) {
      ctx.fillStyle = C.red; // clignote juste avant d'exploser
      ctx.beginPath();
      ctx.arc(x, y - 5, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawPickups(ctx, world, cam, t) {
  for (const k of world.pickups) {
    if (k.wait > 0) continue;
    const x = k.x - cam.x, y = k.y - cam.y - 10 + Math.sin(t * 3 + k.x) * 2;
    const heal = !WEAPONS[k.item], big = k.item === 'bigkit';
    ctx.fillStyle = heal ? 'rgb(128 237 153 / .5)' : 'rgb(255 210 63 / .45)';
    ctx.beginPath();
    ctx.arc(x, y, big ? 13 : 11, 0, Math.PI * 2);
    ctx.fill();
    if (!heal) {
      drawGun(ctx, k.item, x - WEAPONS[k.item].len / 2, y, 0);
      continue;
    }
    // Trousse de soin : boîte blanche à croix rouge (plus grosse pour la grande)
    const s = big ? 9 : 6.5;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 1.5;
    ctx.fillRect(x - s, y - s * 0.8, s * 2, s * 1.6);
    ctx.strokeRect(x - s, y - s * 0.8, s * 2, s * 1.6);
    ctx.fillStyle = C.red;
    ctx.fillRect(x - s * 0.15 - 1, y - s * 0.55, s * 0.3 + 2, s * 1.1);
    ctx.fillRect(x - s * 0.55, y - s * 0.15 - 1, s * 1.1, s * 0.3 + 2);
  }
}

// Particules (côté affichage seulement) : étincelles, débris, fumée, taches d'encre.
export function drawParticles(ctx, parts, cam) {
  for (const q of parts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, q.life / q.max));
    ctx.fillStyle = q.color;
    ctx.beginPath();
    ctx.arc(q.x - cam.x, q.y - cam.y, q.size * (q.grow ? 1 + (1 - q.life / q.max) * 2 : 1), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// Ligne de visée en pointillés (quand on vise avec le stick droit).
export function drawAimLine(ctx, p, cam, firing) {
  const s = shoulder(p), x = s.x - cam.x, y = s.y - cam.y;
  ctx.strokeStyle = firing ? 'rgb(255 59 79 / .8)' : 'rgb(255 59 79 / .45)';
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 6]);
  ctx.beginPath();
  line(ctx, x + Math.cos(p.aim) * 30, y + Math.sin(p.aim) * 30, x + Math.cos(p.aim) * 170, y + Math.sin(p.aim) * 170);
  ctx.stroke();
  ctx.setLineDash([]);
}

// HUD (échelle 1) : vie, carburant, arme et munitions, grenades, scores.
export function drawHud(ctx, me, scores, killsToWin) {
  const bar = (y, v, color, label) => {
    ctx.fillStyle = 'rgb(29 29 39 / .75)';
    ctx.beginPath();
    ctx.roundRect(12, y, 130, 18, 9);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(15, y + 3, 124 * Math.max(0, v), 12, 6);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 9px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(label, 20, y + 12.5);
  };
  bar(10, me.hp / 100, me.hp > 35 ? C.hp : C.red, 'VIE');
  bar(32, me.fuel, me.fuel < 0.25 ? C.red : C.fuel, 'BOTTES');
  ctx.fillStyle = C.ink;
  ctx.font = 'bold 12px system-ui, sans-serif';
  const w = WEAPONS[me.weapon];
  ctx.fillText(`${w.name}  ${me.mag} / ${me.spare < 0 ? '∞' : me.spare}`, 14, 66);
  if (me.reloading > 0) {
    // Barre de recharge
    ctx.fillStyle = 'rgb(29 29 39 / .25)';
    ctx.fillRect(14, 70, 110, 3);
    ctx.fillStyle = C.ink;
    ctx.fillRect(14, 70, 110 * (1 - me.reloading / w.reload), 3);
  }
  for (let i = 0; i < me.grenades; i++) {
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.arc(19 + i * 13, 84, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scores, du meilleur au moins bon
  ctx.textAlign = 'right';
  ctx.font = 'bold 11px system-ui, sans-serif';
  scores.forEach(([name, kills, color], i) => {
    ctx.fillStyle = color;
    ctx.fillText(`${name}  ${kills}`, W - 64, 20 + i * 14);
  });
  ctx.fillStyle = C.ink;
  ctx.globalAlpha = 0.5;
  ctx.fillText(`${killsToWin} pour gagner`, W - 64, 20 + scores.length * 14);
  ctx.globalAlpha = 1;
}

// Bouton rond (grenade ou recharger). b = { x, y, r }. busy : recharge en cours (icône qui tourne).
export function drawButton(ctx, b, kind, label, pressed, busy = false) {
  const { x, y, r } = b;
  ctx.save();
  ctx.globalAlpha = kind === 'grenade' && !label ? 0.15 : pressed ? 0.75 : 0.45;
  ctx.fillStyle = C.ink;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  if (kind === 'grenade') {
    ctx.fillStyle = '#3f6212';
    ctx.beginPath();
    ctx.arc(x, y + 2, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 2, y - r * 0.5, 4, 5);
  } else {
    // Flèche circulaire
    ctx.strokeStyle = '#fff';
    ctx.fillStyle = '#fff';
    ctx.lineWidth = 2.5;
    const a0 = busy ? performance.now() / 120 : 0;
    ctx.beginPath();
    ctx.arc(x, y, r * 0.45, a0, a0 + Math.PI * 1.5);
    ctx.stroke();
    const ex = x + Math.cos(a0 + Math.PI * 1.5) * r * 0.45, ey = y + Math.sin(a0 + Math.PI * 1.5) * r * 0.45;
    ctx.beginPath();
    ctx.arc(ex, ey, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  if (label !== '') ctx.fillText(label, x + r * 0.6, y + r * 0.75);
  ctx.restore();
}
