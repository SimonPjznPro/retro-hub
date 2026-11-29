// Génération des niveaux de Mr. Squeeze (logique pure, testée dans tests/coince.test.js).
//
// Le couloir est découpé en colonnes. Chaque colonne a une hauteur de sol (floor) et une
// hauteur de plafond (ceil), comptées en "crans". Mâchoires fermées, l'espace libre d'une
// colonne vaut ceil - floor : il faut NEED crans pour survivre. Partout ailleurs les deux
// profils s'emboîtent parfaitement (0 cran), sauf les leurres : 1 cran, trop plat.
export const COLS = 7;
export const NEED = 2;
const MAX_H = 6;

const rint = (rand, a, b) => a + Math.floor(rand() * (b - a + 1));

function shuffle(arr, rand) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = rint(rand, 0, i);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// stage : numéro du niveau (1 = tutoriel). from : colonne actuelle du joueur,
// la cachette est placée à au moins 2 colonnes pour l'obliger à bouger.
export function makeLevel(stage, from, rand = Math.random) {
  // Sol en escalier : plat au niveau 1, de plus en plus accidenté ensuite.
  const maxH = Math.min(MAX_H, stage - 1);
  const floor = [];
  let h = rint(rand, 0, maxH);
  for (let c = 0; c < COLS; c++) {
    if (c > 0 && rand() < 0.65) h = Math.max(0, Math.min(maxH, h + rint(rand, -2, 2)));
    floor.push(h);
  }

  const cols = [...Array(COLS).keys()];
  const far = cols.filter((c) => Math.abs(c - from) >= 2);
  const target = far[rint(rand, 0, far.length - 1)];

  const gap = Array(COLS).fill(0);
  gap[target] = NEED;
  const decoys = stage < 3 ? 0 : Math.min(3, Math.floor((stage - 1) / 3));
  for (const c of shuffle(cols.filter((c) => c !== target), rand).slice(0, decoys)) gap[c] = 1;

  return {
    floor,
    ceil: floor.map((f, c) => f + gap[c]),
    target,
    time: Math.max(1.6, 5 - (stage - 1) * 0.15), // secondes avant l'écrasement
  };
}
