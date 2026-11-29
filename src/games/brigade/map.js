// Carte de Doodle Brigade, décrite par des rectangles en tuiles : [x, y, largeur, hauteur].
// Tuiles : 0 = vide, 1 = mur, 2 = caisse (destructible).
export const TILE = 20;
export const COLS = 64, ROWS = 36; // 1280 x 720 px
export const EMPTY = 0, WALL = 1, CRATE = 2;
export const CRATE_HP = 40;

const WALLS = [
  // Bords
  [0, 0, 64, 1], [0, 35, 64, 1], [0, 0, 1, 36], [63, 0, 1, 36],
  // Sol, avec deux fosses
  [1, 31, 20, 4], [26, 32, 12, 3], [43, 31, 20, 4],
  // Plateformes
  [6, 25, 10, 1], [22, 22, 8, 1], [36, 26, 8, 1], [48, 23, 10, 1],
  [12, 16, 9, 1], [30, 14, 6, 1], [42, 16, 10, 1],
  [3, 9, 8, 1], [24, 8, 14, 1], [52, 9, 8, 1],
  // Murets et piliers
  [20, 27, 2, 4], [40, 28, 2, 4], [31, 15, 2, 7], [12, 17, 1, 3], [56, 24, 1, 4],
];

// Caisses : des abris qui finissent par céder.
const CRATES = [
  [17, 29, 2, 2], [44, 29, 2, 2], [27, 30, 2, 2], [9, 23, 2, 2], [50, 21, 2, 2], [33, 12, 2, 2],
];

// Points d'apparition (tuile où se posent les pieds).
export const SPAWNS = [[5, 31], [58, 31], [31, 32], [16, 16], [53, 23], [30, 8]];

// Objets à ramasser : [tuile x, tuile du sol, objet] (une arme, ou une trousse de soin).
export const PICKUPS = [
  [10, 31, 'smg'], [54, 31, 'shotgun'], [35, 8, 'sniper'], [46, 16, 'bazooka'],
  [14, 25, 'shotgun'], [30, 14, 'smg'], [38, 26, 'bazooka'],
  [23, 22, 'medkit'], [56, 23, 'medkit'], [7, 9, 'medkit'], [36, 32, 'bigkit'], [55, 9, 'bigkit'],
];

export function buildMap() {
  const tiles = new Uint8Array(COLS * ROWS);
  const hp = new Float32Array(COLS * ROWS);
  const fill = (rects, type) => {
    for (const [x, y, w, h] of rects) {
      for (let j = y; j < y + h; j++) {
        for (let i = x; i < x + w; i++) {
          tiles[j * COLS + i] = type;
          hp[j * COLS + i] = CRATE_HP;
        }
      }
    }
  };
  fill(WALLS, WALL);
  fill(CRATES, CRATE);
  const inside = (i, j) => i >= 0 && j >= 0 && i < COLS && j < ROWS;
  return {
    w: COLS * TILE, h: ROWS * TILE, cols: COLS, rows: ROWS, tiles, hp,
    spawns: SPAWNS.map(([i, j]) => ({ x: i * TILE + TILE / 2, y: j * TILE })),
    tile: (i, j) => (inside(i, j) ? tiles[j * COLS + i] : WALL),
    // Une tuile hors carte compte comme pleine : on ne sort jamais.
    isSolid: (i, j) => !inside(i, j) || tiles[j * COLS + i] !== EMPTY,
  };
}
