// Contrat d'un jeu (fichier partagé serveur + navigateur) :
//   meta                         -> infos de la bibliothèque ; name/summary = { fr, en } ; bgg = id BoardGameGeek (règles)
//   setup(nbJoueurs, options)    -> état initial { turn, winner: null, ... } ; options choisies par l'hôte
//   meta.options                 -> optionnel, [{ id, label: {fr,en}, choices: [{ id, label: {fr,en} }] }]
//   move(state, joueur, coup)    -> nouvel état, ou throw Error('cléDeTraduction') si coup illégal
//   strings                      -> optionnel, { fr: {clé: texte}, en: {...} } propres au jeu
//   render(state, el, { me, play, t, players, colors }) -> dessine dans el ; play(coup) envoie un coup ; t(clé, params) traduit ; colors[i] = couleur du joueur i
//   view(state, joueur)          -> optionnel, masque l'info cachée
//   waitingFor(state)            -> optionnel, joueurs attendus (choix simultanés) ; défaut [state.turn]
//   status(state, { me, t, players }) -> optionnel, texte d'état personnalisé (HTML)
//   seat(state, joueur, t)       -> optionnel, courte info affichée sous le joueur autour de la table (cartes, argent...)
//   bot(state, joueur)           -> optionnel, coup d'un joueur fantôme (reçoit la vue du joueur)
//   meta.rules = { fr, en }      -> règles résumées (HTML) affichées pendant la partie
//   meta.icon                    -> petite image SVG pour la bibliothèque
// winner : index du gagnant, ou 'draw'.
export const meta = {
  id: 'tictactoe',
  name: { fr: 'Morpion', en: 'Tic-Tac-Toe' },
  bgg: 11901,
  minPlayers: 2,
  maxPlayers: 2,
  summary: { fr: 'Alignez 3 symboles en ligne, colonne ou diagonale.', en: 'Get 3 in a row, column or diagonal.' },
  rules: {
    fr: `<p>Plateau de 3×3 cases. Le premier joueur joue les X, le second les O.</p>
      <p>À tour de rôle, chacun pose son symbole dans une case vide.</p>
      <p>Le premier à aligner 3 symboles (ligne, colonne ou diagonale) gagne. Si les 9 cases sont remplies sans alignement, c'est un match nul.</p>`,
    en: `<p>3×3 grid. First player is X, second is O.</p>
      <p>Players take turns placing their symbol in an empty cell.</p>
      <p>First to get 3 in a row (row, column or diagonal) wins. If all 9 cells fill up with no line, it's a draw.</p>`,
  },
  icon: `<svg viewBox="0 0 90 90" stroke-width="6" stroke-linecap="round" fill="none">
    <path d="M30 5v80M60 5v80M5 30h80M5 60h80" stroke="#8888"/>
    <path d="M8 8l14 14M22 8L8 22M68 38l14 14M82 38L68 52" stroke="#5b4bdb"/>
    <circle cx="45" cy="45" r="8" stroke="#e53935"/><circle cx="15" cy="75" r="8" stroke="#e53935"/></svg>`,
};

const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const SYM = ['X', 'O'];

export function setup() {
  return { board: Array(9).fill(null), turn: 0, winner: null };
}

export function move(state, player, cell) {
  if (player !== state.turn) throw new Error('notYourTurn');
  if (!Number.isInteger(cell) || cell < 0 || cell > 8 || state.board[cell] !== null) throw new Error('invalidCell');
  const board = state.board.with(cell, player);
  const won = LINES.some(l => l.every(i => board[i] === player));
  return {
    board,
    turn: 1 - player,
    winner: won ? player : board.every(c => c !== null) ? 'draw' : null,
  };
}

export function bot(state) {
  const free = state.board.flatMap((c, i) => (c === null ? [i] : []));
  return free[Math.floor(Math.random() * free.length)];
}

export function render(state, el, { me, play }) {
  el.innerHTML = `<div class="grid" style="grid-template-columns:repeat(3,64px)">${state.board
    .map((c, i) => `<button class="cell" data-i="${i}" ${c !== null || state.turn !== me || state.winner != null ? 'disabled' : ''}>${c === null ? '' : SYM[c]}</button>`)
    .join('')}</div>`;
  el.querySelectorAll('.cell').forEach(b => (b.onclick = () => play(+b.dataset.i)));
}

export const strings = { fr: { h_cell: '{name} joue en case {n}' }, en: { h_cell: '{name} plays square {n}' } };
export const describe = (b, p, cell) => ({ k: 'h_cell', a: { n: cell + 1 } });
