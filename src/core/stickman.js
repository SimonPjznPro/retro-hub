// Stickman articulé dessiné au canvas, partagé par tous les jeux.
// (x, y) = point au sol sous ses pieds, h = taille totale. Les pieds restent au sol
// quelle que soit la pose (le jeu gère lui-même la hauteur d'un saut en changeant y).
//
// Angles en radians : 0 = membre vers le bas, positif = vers l'avant (le sens du regard).
// Chaque membre = [angle du segment haut, pliage du segment bas].

const POSES = {
  idle: (t) => {
    const s = Math.sin(t * 3) * 0.06;
    return { lean: 0, armF: [0.35 + s, -0.2], armB: [-0.35 - s, -0.2], legF: [0.12, 0], legB: [-0.12, 0], face: 'smile' };
  },
  run: (t) => {
    const s = Math.sin(t * 16);
    return {
      lean: 0.25,
      armF: [s * 1.1, -1.4], armB: [-s * 1.1, -1.4],
      legF: [s * 0.9, -Math.max(0, s) * 1.4 - 0.2], legB: [-s * 0.9, -Math.max(0, -s) * 1.4 - 0.2],
      face: 'flat',
    };
  },
  jump: () => ({ lean: -0.05, armF: [2.1, 0.4], armB: [-2.1, -0.4], legF: [0.8, -1.7], legB: [-0.6, -0.5], face: 'O' }),
  squash: () => ({ lean: 0.1, armF: [1.2, -0.4], armB: [0.8, -0.4], legF: [1.2, -2.4], legB: [0.7, -2.4], face: 'flat' }),
  panic: (t) => {
    const s = Math.sin(t * 25);
    return { lean: -0.1, armF: [2.1 + s * 0.4, s * 0.7], armB: [-2.1 - s * 0.4, -s * 0.7], legF: [0.25, -0.3], legB: [-0.25, -0.3], face: 'O' };
  },
  dead: () => ({ lean: 0, armF: [1.9, 0], armB: [-1.9, 0], legF: [0.5, 0], legB: [-0.5, 0], face: 'X' }),
};

export const POSE_NAMES = Object.keys(POSES);

// Bout d'un membre à deux segments de longueur len, partant de (x, y).
function limb(x, y, len, [a1, a2]) {
  const kx = x + Math.sin(a1) * len, ky = y + Math.cos(a1) * len;
  return [kx, ky, kx + Math.sin(a1 + a2) * len, ky + Math.cos(a1 + a2) * len];
}

export function drawStickman(ctx, {
  x, y, h = 60, pose = 'idle', t = 0, flip = false,
  squash = 1, // < 1 : écrasé, > 1 : étiré (s'applique depuis les pieds)
  color = '#f4f4f8', ink = '#16161d',
  sweat = false, // gouttes de sueur qui s'envolent de la tête (stress)
}) {
  const p = POSES[pose](t);
  const u = h / 60; // tout est dessiné en "unités" sur un stickman de 60 de haut

  ctx.save();
  ctx.translate(x, y);
  ctx.scale((flip ? -1 : 1) * u / squash, u * squash);

  // Les jambes plient : on remonte la hanche pour garder le pied le plus bas au sol.
  const legF = limb(0, 0, 12, p.legF), legB = limb(0, 0, 12, p.legB);
  const hipY = -Math.max(legF[3], legB[3]);
  const nx = Math.sin(p.lean) * 20, ny = hipY - Math.cos(p.lean) * 20; // cou
  const hx = nx + Math.sin(p.lean) * 9, hy = ny - Math.cos(p.lean) * 9; // centre de la tête

  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  for (const [kx, ky, ex, ey] of [legB, legF]) {
    ctx.moveTo(0, hipY);
    ctx.lineTo(kx, ky + hipY);
    ctx.lineTo(ex, ey + hipY);
  }
  ctx.moveTo(0, hipY);
  ctx.lineTo(nx, ny);
  for (const a of [p.armB, p.armF]) {
    const [kx, ky, ex, ey] = limb(nx, ny + 2, 9, a);
    ctx.moveTo(nx, ny + 2);
    ctx.lineTo(kx, ky);
    ctx.lineTo(ex, ey);
  }
  ctx.stroke();

  // Tête pleine + visage tourné vers l'avant.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(hx, hy, 8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = ctx.strokeStyle = ink;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  if (p.face === 'X') {
    for (const ex of [hx + 0.5, hx + 5]) {
      ctx.moveTo(ex - 1.6, hy - 3.6); ctx.lineTo(ex + 1.6, hy - 0.4);
      ctx.moveTo(ex + 1.6, hy - 3.6); ctx.lineTo(ex - 1.6, hy - 0.4);
    }
    ctx.stroke();
  } else {
    const r = p.face === 'O' ? 1.7 : 1.2; // yeux écarquillés quand ça panique
    ctx.arc(hx + 0.5, hy - 2, r, 0, Math.PI * 2);
    ctx.arc(hx + 5, hy - 2, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  if (p.face === 'O') {
    ctx.arc(hx + 3, hy + 3.5, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.face === 'smile') {
    ctx.arc(hx + 3, hy + 1.5, 2.5, 0.3, Math.PI - 0.3);
    ctx.stroke();
  } else {
    ctx.moveTo(hx + 1, hy + 3.5);
    ctx.lineTo(hx + 5.5, hy + 3.5);
    ctx.stroke();
  }

  if (sweat) {
    ctx.fillStyle = '#4cc9f0';
    for (const k of [0, 0.5]) {
      const p = (t * 1.8 + k) % 1; // chaque goutte décrit une petite parabole vers l'arrière
      ctx.beginPath();
      ctx.arc(hx - 7 - p * 9, hy - 8 - p * 8 + p * p * 14, 2 * (1 - p * 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}
