export const meta = {
  id: 'connect4',
  name: { fr: '4 en ligne', en: 'Four in a Row' }, // nom générique (jeu traditionnel « Captain's Mistress »)
  bgg: 2719,
  minPlayers: 2,
  maxPlayers: 2,
  summary: { fr: 'Lâchez vos jetons dans une colonne ; alignez-en 4.', en: 'Drop discs into columns; line up 4.' },
  rules: {
    fr: `<p>Grille verticale de 7 colonnes et 6 rangées. Chaque joueur a sa couleur ; le premier joueur est tiré au sort.</p>
      <p>À son tour, on lâche un jeton dans une colonne non pleine : il tombe le plus bas possible.</p>
      <p>Le premier à aligner 4 jetons (horizontal, vertical ou diagonal) gagne. Grille pleine sans alignement : match nul.</p>`,
    en: `<p>Vertical grid of 7 columns and 6 rows. Each player has a color; the first player is chosen at random.</p>
      <p>On your turn, drop a disc into a non-full column: it falls to the lowest free spot.</p>
      <p>First to line up 4 discs (horizontally, vertically or diagonally) wins. Full grid with no line: draw.</p>`,
  },
  icon: `<svg viewBox="0 0 140 120"><rect width="140" height="120" rx="10" fill="#3949ab"/>
    ${[...Array(12)].map((_, i) => `<circle cx="${23 + (i % 4) * 31}" cy="${22 + Math.floor(i / 4) * 38}" r="12"
      fill="${['#dde3f0','#dde3f0','#fdd835','#dde3f0','#dde3f0','#e53935','#fdd835','#dde3f0','#e53935','#e53935','#fdd835','#fdd835'][i]}"/>`).join('')}</svg>`,
};

const COLS = 7, ROWS = 6;
const COLORS = ['#e53935', '#fdd835'];

export function setup() {
  // Le premier joueur est tiré au sort (livret, règle 2).
  return { board: Array(COLS * ROWS).fill(null), turn: Math.random() < 0.5 ? 0 : 1, winner: null };
}

function fourFrom(board, r, c, dr, dc, p) {
  for (let k = 0; k < 4; k++) {
    const rr = r + dr * k, cc = c + dc * k;
    if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS || board[rr * COLS + cc] !== p) return false;
  }
  return true;
}

export function move(state, player, col) {
  if (player !== state.turn) throw new Error('notYourTurn');
  if (!Number.isInteger(col) || col < 0 || col >= COLS) throw new Error('invalidColumn');
  let row = ROWS - 1;
  while (row >= 0 && state.board[row * COLS + col] !== null) row--;
  if (row < 0) throw new Error('columnFull');
  const board = state.board.with(row * COLS + col, player);
  const won = [[0,1],[1,0],[1,1],[1,-1]].some(([dr, dc]) =>
    [-3,-2,-1,0].some(k => fourFrom(board, row + dr * k, col + dc * k, dr, dc, player)));
  return {
    board,
    turn: 1 - player,
    winner: won ? player : board.every(c => c !== null) ? 'draw' : null,
  };
}

export function bot(state) {
  const cols = [...Array(COLS).keys()].filter(c => state.board[c] === null);
  return cols[Math.floor(Math.random() * cols.length)];
}

export function render(state, el, { me, play }) {
  const myTurn = state.turn === me && state.winner == null;
  el.innerHTML = `<div class="grid" style="grid-template-columns:repeat(${COLS},48px)">${state.board
    .map((c, i) => `<button class="cell round" data-c="${i % COLS}" ${myTurn ? '' : 'disabled'}
      style="background:${c === null ? 'var(--hole)' : COLORS[c]}" aria-label="colonne ${(i % COLS) + 1}"></button>`)
    .join('')}</div>`;
  el.querySelectorAll('.cell').forEach(b => (b.onclick = () => play(+b.dataset.c)));
}

export const strings = { fr: { h_col: '{name} joue en colonne {n}' }, en: { h_col: '{name} plays column {n}' } };
export const describe = (b, p, col) => ({ k: 'h_col', a: { n: col + 1 } });
