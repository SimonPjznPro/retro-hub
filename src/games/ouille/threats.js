// Menaces de M. Ouille (logique pure, testée dans tests/ouille.test.js).
//
// Une menace balaie une ligne ou une colonne de la grille N x N, après un temps
// d'avertissement (warn) pendant lequel une flèche l'annonce. Les positions le long
// de la ligne sont en "cases" : 0 = bord d'entrée côté dir > 0, N = bord opposé.
//
// Déroulé : un niveau par type de menace (ORDER), chacun fait de WAVES vagues de plus en
// plus nombreuses et rapides. Après le dernier type : INFERNO, tout mélangé, sans fin.
export const N = 6;
export const WAVES = 6;

export const KINDS = {
  rock: { warn: 1.0, speed: 5, r: 0.45, label: 'ROCHERS' },
  cannon: { warn: 0.8, speed: 9, r: 0.3, label: 'BOULETS' },
  laser: { warn: 1.0, life: 0.35, label: 'LASERS' },
  missile: { warn: 0.9, speed: 3, accel: 14, r: 0.35, label: 'MISSILES' },
  pillar: { warn: 0.9, life: 1.1, label: 'PILIERS' },
  gunner: { warn: 1.0, speed: 15, r: 0.2, label: 'TIREURS' },
};
export const ORDER = Object.keys(KINDS);
export const levelLabel = (level) => (level < ORDER.length ? KINDS[ORDER[level]].label : 'INFERNO');

const rint = (rand, a, b) => a + Math.floor(rand() * (b - a + 1));
const clamp = (v) => Math.max(0, Math.min(N - 1, v));

// Temps écoulé depuis la fin de l'avertissement (négatif pendant l'avertissement).
export const active = (th) => th.t - th.warn;

// Position du projectile le long de la ligne (en cases).
export function pos(th) {
  const { speed, accel = 0 } = KINDS[th.kind];
  const e = active(th);
  const dist = th.mul * (speed * e + (accel * e * e) / 2);
  return th.dir > 0 ? -1 + dist : N + 1 - dist;
}

const life = (th) => KINDS[th.kind].life / th.mul;

// Longueur sortie d'un pilier : sort puis rentre.
export const pillarExt = (th) => N * Math.max(0, Math.sin((Math.PI * active(th)) / life(th)));

// La menace touche-t-elle la case k de sa ligne ?
export function covers(th, k) {
  const e = active(th);
  if (e < 0) return false;
  const x = k + 0.5;
  if (th.kind === 'laser') return e < life(th);
  if (th.kind === 'pillar') {
    const ext = pillarExt(th) - 0.2; // petite marge : il faut vraiment être touché
    return th.dir > 0 ? x < ext : x > N - ext;
  }
  return Math.abs(x - pos(th)) < KINDS[th.kind].r + 0.3;
}

export function done(th) {
  const e = active(th);
  if (KINDS[th.kind].life) return e > life(th);
  return th.dir > 0 ? pos(th) > N + 1.5 : pos(th) < -1.5;
}

// Paramètres d'une vague : nombre de menaces, vitesse, durée de l'avertissement.
export function waveParams(level, wave) {
  if (level >= ORDER.length) {
    const w = (level - ORDER.length) * WAVES + wave; // Inferno : ça monte sans fin
    return { count: Math.min(8, 3 + Math.floor(w / 3)), mul: 1.3 + w * 0.04, warnK: Math.max(0.3, 0.8 - w * 0.012) }; // pas de plafond : tout finit par tomber
  }
  return {
    count: Math.min(8, 1 + wave + Math.floor(level / 2)),
    mul: 1 + wave * 0.1 + level * 0.05,
    warnK: Math.max(0.6, 1 - wave * 0.06 - level * 0.03),
  };
}

// Une vague = plusieurs menaces lancées presque ensemble. Garantie d'équité : une case
// sûre existe à 1 ou 2 pas du joueur (sa propre case est toujours menacée : il doit bouger).
export function makeWave(level, wave, player, rand = Math.random) {
  const { count, mul, warnK } = waveParams(level, wave);
  let sc, sr;
  do {
    sc = clamp(player.c + rint(rand, -1, 1));
    sr = clamp(player.r + rint(rand, -1, 1));
  } while (sc === player.c && sr === player.r);

  const lines = [];
  for (let i = 0; i < N; i++) {
    if (i !== sr) lines.push(['row', i]);
    if (i !== sc) lines.push(['col', i]);
  }
  // Toujours une ligne qui passe par le joueur, puis des lignes au hasard.
  const must = sr !== player.r ? ['row', player.r] : ['col', player.c];
  const rest = lines.filter(([a, i]) => a !== must[0] || i !== must[1]);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = rint(rand, 0, i);
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }

  return [must, ...rest.slice(0, count - 1)].map(([axis, index]) => {
    const kind = level < ORDER.length ? ORDER[level] : ORDER[rint(rand, 0, ORDER.length - 1)];
    return {
      kind, axis, index, mul,
      dir: rand() < 0.5 ? 1 : -1,
      warn: KINDS[kind].warn * warnK,
      t: -rand() * 0.25, // léger décalage : une salve, pas un bloc parfait
    };
  });
}
