// Menaces de M. Ouille (logique pure, testée dans tests/ouille.test.js).
//
// Une menace balaie une ligne ou une colonne de la grille N x N, après un temps
// d'avertissement (warn) pendant lequel une flèche l'annonce. Les positions le long
// de la ligne sont en "cases" : 0 = bord d'entrée côté dir > 0, N = bord opposé.
export const N = 6;

// Dans l'ordre de déblocage (unlock = score à atteindre).
export const KINDS = {
  rock: { unlock: 0, warn: 0.9, speed: 5, r: 0.45, label: 'ROCHERS' },
  cannon: { unlock: 8, warn: 0.6, speed: 10, r: 0.3, label: 'BOULETS' },
  laser: { unlock: 20, warn: 1.0, life: 0.35, label: 'LASERS' },
  missile: { unlock: 35, warn: 0.8, speed: 3, accel: 16, r: 0.35, aimed: true, label: 'MISSILES' },
  pillar: { unlock: 50, warn: 0.9, life: 1.1, label: 'PILIERS' },
  gunner: { unlock: 70, warn: 0.9, speed: 16, r: 0.2, aimed: true, label: 'TIREURS' },
};

export const unlocked = (score) => Object.keys(KINDS).filter((k) => score >= KINDS[k].unlock);
export const nextUnlock = (score) => Object.values(KINDS).find((k) => k.unlock > score);

// Temps écoulé depuis la fin de l'avertissement (négatif pendant l'avertissement).
export const active = (th) => th.t - KINDS[th.kind].warn;

// Position du projectile le long de la ligne (en cases).
export function pos(th) {
  const { speed, accel = 0 } = KINDS[th.kind];
  const e = active(th);
  const dist = speed * e + (accel * e * e) / 2;
  return th.dir > 0 ? -1 + dist : N + 1 - dist;
}

// Longueur sortie d'un pilier : sort puis rentre.
export const pillarExt = (th) => N * Math.max(0, Math.sin((Math.PI * active(th)) / KINDS.pillar.life));

// La menace touche-t-elle la case k de sa ligne ?
export function covers(th, k) {
  const e = active(th);
  if (e < 0) return false;
  const x = k + 0.5;
  if (th.kind === 'laser') return e < KINDS.laser.life;
  if (th.kind === 'pillar') {
    const ext = pillarExt(th) - 0.2; // petite marge : il faut vraiment être touché
    return th.dir > 0 ? x < ext : x > N - ext;
  }
  return Math.abs(x - pos(th)) < KINDS[th.kind].r + 0.3;
}

export function done(th) {
  const e = active(th);
  const { life } = KINDS[th.kind];
  if (life) return e > life;
  return th.dir > 0 ? pos(th) > N + 1.5 : pos(th) < -1.5;
}

// Nouvelle menace. Les types visés (aimed) prennent la ligne ou la colonne du joueur.
export function spawn(score, player, rand = Math.random) {
  const kinds = unlocked(score);
  // Le dernier type débloqué sort plus souvent : on le découvre vraiment.
  const kind = rand() < 0.35 ? kinds[kinds.length - 1] : kinds[Math.floor(rand() * kinds.length)];
  const axis = rand() < 0.5 ? 'row' : 'col';
  const index = KINDS[kind].aimed ? (axis === 'row' ? player.r : player.c) : Math.floor(rand() * N);
  return { kind, axis, index, dir: rand() < 0.5 ? 1 : -1, t: 0 };
}

// Rythme : plus le score monte, plus les menaces sont nombreuses et rapprochées.
export const spawnDelay = (score) => Math.max(0.35, 1.3 - score * 0.012);
export const maxThreats = (score) => Math.min(7, 2 + Math.floor(score / 10));
