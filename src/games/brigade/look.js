import { load, save } from '../../core/store.js';

// Tenue d'un soldat de Doodle Brigade : 4 emplacements, chacun un indice de pièce.
// Une tenue s'écrit en 4 chiffres "tête torse bras jambes" (ex. "1203") : compacte pour le réseau.
// Chaque pièce dessine sur la couche 'back' (avant le corps) et/ou 'front' (par-dessus le soldat).
// g = repères du soldat calculés dans drawSoldier (voir draw.js) ; face = 1 si la tête regarde à droite.
const OLIVE = '#5b6b2f', KHAKI = '#b59a5b', RED = '#c0392b', INK = '#1d1d27';

const blob = (ctx, x, y, r, fill) => {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};
const stroke = (ctx, color, w, pts) => {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
};
// Pan de tissu qui flotte derrière (bandana, écharpe) : ondule avec le temps.
const tail = (ctx, g, x, y, color) => {
  const w = Math.sin(g.t * 14 + x) * 1.5;
  stroke(ctx, color, 2, [[x, y], [x - g.face * 5, y + 1 + w], [x - g.face * 9, y + 2 - w]]);
};

export const PARTS = {
  head: [
    { name: 'Nu' },
    { name: 'Casque', front(ctx, g) {
      ctx.fillStyle = OLIVE;
      ctx.beginPath();
      ctx.arc(g.hx, g.hy - 0.5, 7.5, Math.PI, 0);
      ctx.fill();
      stroke(ctx, INK, 1.5, [[g.hx - 9, g.hy - 0.5], [g.hx + 9, g.hy - 0.5]]);
    } },
    { name: 'Béret', front(ctx, g) {
      ctx.fillStyle = RED;
      ctx.beginPath();
      ctx.ellipse(g.hx - g.face * 1.5, g.hy - 5, 7.5, 3.2, -g.face * 0.25, 0, Math.PI * 2);
      ctx.fill();
    } },
    { name: 'Bandana', front(ctx, g) {
      stroke(ctx, RED, 2.5, [[g.hx - 6, g.hy - 2.5], [g.hx + 6, g.hy - 2.5]]);
      tail(ctx, g, g.hx - g.face * 6, g.hy - 2.5, RED);
    } },
    { name: 'Casquette', front(ctx, g) {
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(g.hx, g.hy - 1, 6.5, Math.PI, 0);
      ctx.fill();
      stroke(ctx, '#2563eb', 2.5, [[g.hx, g.hy - 1.5], [g.hx + g.face * 10, g.hy - 1]]); // visière
    } },
    { name: 'Crête', front(ctx, g) {
      ctx.fillStyle = '#e85d04';
      ctx.beginPath();
      ctx.moveTo(g.hx - g.face * 6, g.hy - 3);
      for (let i = 0; i < 4; i++) {
        ctx.lineTo(g.hx + g.face * (-5 + i * 3.5), g.hy - 12 + (i % 2));
        ctx.lineTo(g.hx + g.face * (-3.5 + i * 3.5), g.hy - 5.5);
      }
      ctx.fill();
    } },
  ],
  torso: [
    { name: 'Simple' },
    { name: 'Gilet', front(ctx, g) {
      stroke(ctx, KHAKI, 7, [[g.hip.x, g.hip.y - 1.5], [g.neck.x, g.neck.y + 2.5]]);
      stroke(ctx, INK, 1, [[g.hip.x - 2, g.hip.y - 4], [g.neck.x - 2, g.neck.y + 4]]);
    } },
    { name: 'Sac à dos', back(ctx, g) {
      const bx = (g.hip.x + g.neck.x) / 2 - g.dir * 5, by = (g.hip.y + g.neck.y) / 2 - 1;
      ctx.fillStyle = OLIVE;
      ctx.fillRect(bx - 3.5, by - 5, 7, 9);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.2;
      ctx.strokeRect(bx - 3.5, by - 5, 7, 9);
    } },
    { name: 'Cartouchière', front(ctx, g) {
      const a = [g.neck.x - g.dir * 3, g.neck.y + 1], b = [g.hip.x + g.dir * 3, g.hip.y - 1];
      stroke(ctx, '#6b4423', 2.5, [a, b]);
      for (let k = 0.2; k < 1; k += 0.2) blob(ctx, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, 1.1, '#f4c430');
    } },
    { name: 'Écharpe', front(ctx, g) {
      stroke(ctx, '#d62828', 3, [[g.neck.x - 3, g.neck.y + 0.5], [g.neck.x + 3, g.neck.y + 0.5]]);
      tail(ctx, g, g.neck.x - g.face * 2, g.neck.y + 1, '#d62828');
    } },
  ],
  arms: [
    { name: 'Simple' },
    { name: 'Gants', front(ctx, g) {
      for (const [x, y] of g.hands) blob(ctx, x, y, 2.3, '#a0522d');
    } },
    { name: 'Épaulettes', front(ctx, g) {
      ctx.fillStyle = OLIVE;
      ctx.beginPath();
      ctx.ellipse(g.sh.x, g.sh.y, 4.5, 2.6, g.aim, 0, Math.PI * 2);
      ctx.fill();
    } },
    { name: 'Brassard', front(ctx, g) {
      const [x, y] = g.hands[0];
      blob(ctx, (g.sh.x + x) / 2, (g.sh.y + y) / 2, 2.2, RED);
    } },
  ],
  legs: [
    { name: 'Simple' },
    { name: 'Rangers', front(ctx, g) {
      for (const [x, y] of g.feet) stroke(ctx, '#3b2f2f', 4, [[x, y - 5], [x, y]]);
    } },
    { name: 'Genouillères', front(ctx, g) {
      for (const [x, y] of g.feet) blob(ctx, (g.hip.x + x) / 2, (g.hip.y + y) / 2, 2.2, '#52525b');
    } },
    { name: 'Treillis', back(ctx, g) {
      for (const f of g.feet) stroke(ctx, OLIVE, 5.5, [[g.hip.x, g.hip.y], f]);
    } },
  ],
};
export const SLOTS = [['head', 'Tête'], ['torso', 'Torse'], ['arms', 'Bras'], ['legs', 'Jambes']];
// Ordre de dessin : des jambes à la tête.
const ORDER = [3, 1, 2, 0];

export const DEFAULT_LOOK = '1000';

// Tenue reçue du réseau ou du stockage : 4 chiffres, chacun borné au nombre de pièces.
export function cleanLook(s) {
  if (typeof s !== 'string' || !/^\d{4}$/.test(s)) return DEFAULT_LOOK;
  return SLOTS.map(([k], i) => Math.min(+s[i], PARTS[k].length - 1)).join('');
}

export const randomLook = (rand = Math.random) => SLOTS.map(([k]) => Math.floor(rand() * PARTS[k].length)).join('');

export const myLook = () => cleanLook(load('brigade-look', DEFAULT_LOOK));
export const saveLook = (look) => save('brigade-look', cleanLook(look));

export function drawLook(ctx, look, layer, g) {
  for (const i of ORDER) PARTS[SLOTS[i][0]][+look[i]]?.[layer]?.(ctx, g);
}
