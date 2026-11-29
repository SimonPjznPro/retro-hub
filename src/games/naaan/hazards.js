// Dangers de Mr. Nope (logique pure, testée dans tests/naaan.test.js).
//
// Le stickman ne bouge qu'horizontalement (courir vers le bouton / se laisser emporter vers
// les pics) : tous les dangers frappent donc à un endroit précis, après un avertissement.
// On les esquive en se trouvant ailleurs au bon moment.
export const W = 640, H = 360;
export const GROUND = 296; // dessus du tapis roulant
export const BUTTON_X = 70; // bouton à gauche
export const PRESS_X = BUTTON_X + 30; // position du stickman quand il appuie
export const SPIKES_X = 596; // mur à pics à droite
export const DEATH_X = SPIKES_X - 16;

export const HAZ = {
  bug: { warn: 1.0, active: 0.12, w: 34 }, // bestiole qui tombe du plafond
  arc: { warn: 1.2, active: 0.7, w: 100 }, // le bouton se met à grésiller
  floor: { warn: 0.8, active: 0.6, w: 90 }, // une portion du tapis s'électrifie
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const age = (h) => h.t - HAZ[h.kind].warn; // < 0 : encore en avertissement

// Zone [gauche, droite] touchée par le danger.
export function zone(h) {
  if (h.kind === 'arc') return [0, BUTTON_X + HAZ.arc.w];
  const half = HAZ[h.kind].w / 2;
  return [h.x - half, h.x + half];
}

// Le stickman (centre x, demi-largeur ~8 px) est-il touché ?
export function hits(h, x) {
  const e = age(h);
  if (e < 0 || e > HAZ[h.kind].active) return false;
  const [a, b] = zone(h);
  return x + 8 > a && x - 8 < b;
}

export const done = (h) => age(h) > HAZ[h.kind].active + 0.3;

// Réglages d'un niveau (0 = premier) : tout accélère et se densifie.
export function levelParams(level) {
  return {
    conveyor: 110 + level * 8, // vitesse du tapis vers les pics (px/s)
    run: 270 + level * 6, // vitesse de course vers le bouton
    fill: Math.max(0.16, 0.34 - level * 0.025), // jauge gagnée par seconde d'appui
    bugEvery: Math.max(0.35, 1.6 - level * 0.15),
    arcEvery: level >= 1 ? Math.max(2.2, 5 - level * 0.4) : Infinity,
    floorEvery: level >= 2 ? Math.max(1.8, 4.5 - level * 0.3) : Infinity,
    rainEvery: level >= 3 ? Math.max(5, 10 - level * 0.6) : Infinity,
  };
}

// Zone de repli quand le bouton grésille : il faut pouvoir la traverser librement.
export const ESCAPE = BUTTON_X + HAZ.arc.w + 50;
const arcPending = (hazards) => hazards.some((h) => h.kind === 'arc' && age(h) < HAZ.arc.active);

// Bestiole : vise autour du joueur, mais jamais dans la zone de repli pendant un arc.
export function spawnBug(px, rand, hazards = []) {
  const min = arcPending(hazards) ? ESCAPE + 60 : PRESS_X; // +60 : une vraie zone refuge
  return { kind: 'bug', x: clamp(px + (rand() - 0.5) * 240, min, DEATH_X - 20), t: 0 };
}
// Arc : attend que les bestioles qui tombent dans la zone de repli aient atterri.
export function spawnArc(hazards = []) {
  const waits = hazards.filter((h) => h.kind === 'bug' && zone(h)[0] < ESCAPE).map((h) => -age(h) + HAZ.bug.active);
  return { kind: 'arc', t: -Math.max(0, ...waits) };
}
// Portion électrifiée : jamais sur le joueur (110 px mini), pour lui laisser de quoi reculer,
// ni dans la zone de repli de l'arc du bouton (sinon on serait coincé entre les deux).
const FLOOR_MIN = ESCAPE + 10 + HAZ.floor.w / 2;
export function spawnFloor(px, rand) {
  const side = rand() < 0.5 ? -1 : 1, d = 110 + rand() * 90;
  const ok = (x) => x >= FLOOR_MIN && x <= DEATH_X - 50;
  const x = [px + side * d, px - side * d].find(ok);
  return x === undefined ? null : { kind: 'floor', x, t: 0 }; // pas de place : on n'en met pas
}
// Pluie : une rangée de bestioles qui tombent l'une après l'autre en balayant le tapis.
export function spawnRain(rand) {
  const fromLeft = rand() < 0.5;
  return Array.from({ length: 6 }, (_, i) => ({
    kind: 'bug',
    x: PRESS_X + 30 + (fromLeft ? i : 5 - i) * 80,
    t: -i * 0.18,
  }));
}
