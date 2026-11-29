// Carte de Doodle Brigade, décrite par des rectangles en tuiles : [x, y, largeur, hauteur].
// Plus simple à retoucher qu'un dessin ASCII, et la grille de tuiles qui en sort rend les
// collisions (et plus tard les décors destructibles) faciles.
export const TILE = 20;
export const COLS = 64, ROWS = 36; // 1280 x 720 px : deux écrans sur deux

const SOLID = [
  // Bords
  [0, 0, 64, 1], [0, 35, 64, 1], [0, 0, 1, 36], [63, 0, 1, 36],
  // Sol, avec deux fosses
  [1, 31, 20, 4], [26, 32, 12, 3], [43, 31, 20, 4],
  // Plateformes
  [6, 25, 10, 1], [22, 22, 8, 1], [36, 26, 8, 1], [48, 23, 10, 1],
  [12, 16, 9, 1], [30, 14, 6, 1], [42, 16, 10, 1],
  [3, 9, 8, 1], [24, 8, 14, 1], [52, 9, 8, 1],
  // Murets et piliers pour se cacher
  [20, 27, 2, 4], [40, 28, 2, 4], [31, 15, 2, 7], [12, 17, 1, 3], [56, 24, 1, 4],
];

// Points d'apparition (tuile où se posent les pieds).
export const SPAWNS = [[5, 31], [58, 31], [31, 32], [16, 16], [52, 23], [30, 8]];

export function buildMap() {
  const solid = new Uint8Array(COLS * ROWS);
  for (const [x, y, w, h] of SOLID) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) solid[j * COLS + i] = 1;
  }
  return {
    w: COLS * TILE, h: ROWS * TILE, cols: COLS, rows: ROWS, solid,
    spawns: SPAWNS.map(([i, j]) => ({ x: i * TILE + TILE / 2, y: j * TILE })),
    // Une tuile hors carte compte comme pleine : on ne sort jamais.
    isSolid: (i, j) => i < 0 || j < 0 || i >= COLS || j >= ROWS || solid[j * COLS + i] === 1,
  };
}
