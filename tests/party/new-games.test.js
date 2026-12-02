import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../src/party/games/poker.js';
import * as BJ from '../../src/party/games/blackjack.js';
import * as D from '../../src/party/games/dames.js';
import * as C from '../../src/party/games/echecs.js';

test('Poker : classement des mains', () => {
  const r = c => P.rank7(c.split(' '))[0];
  assert.equal(r('AS KS QS JS TS 2H 3D'), 8);           // quinte flush
  assert.equal(r('9S 9H 9D 9C 2S 3H 4D'), 7);           // carré
  assert.equal(r('9S 9H 9D 2C 2S 3H 4D'), 6);           // full
  assert.equal(r('AS 9S 7S 4S 2S 3H 4D'), 5);           // couleur
  assert.equal(r('AS 2H 3D 4C 5S 9H KD'), 4);           // quinte As-5
  assert.equal(r('AS AH 3D 3C 5S 9H KD'), 2);
  assert.ok(P.cmp(P.rank7('AS AH KD 7C 5S 3H 2D'.split(' ')), P.rank7('AS AH QD 7C 5S 3H 2D'.split(' '))) > 0); // kicker
});

test('Poker : tapis et pot annexe', () => {
  // 3 joueurs : 0 a 100 jetons et la meilleure main, 1 et 2 vont plus loin.
  let s = P.setup(3);
  s = { ...s, chips: [100, 1000, 1000], dealer: 0, hand: 1 };
  s.hole = [['AS', 'AH'], ['KS', 'KH'], ['2C', '7D']];
  s.deck = ['3S', '8H', '9D', 'JC', 'QD', '4H'].reverse(); // flop 3S 8H 9D, turn JC, river QD
  s.board = []; s.street = 0; s.folded = [false, false, false]; s.bets = [0, 0, 0]; s.total = [0, 0, 0];
  s.current = 0; s.minRaise = 20; s.acted = [false, false, false]; s.turn = 0; s.bb = 20;
  s = P.move(s, 0, { raise: 100 });                      // tapis
  s = P.move(s, 1, { raise: 300 });
  s = P.move(s, 2, 'call');
  for (let k = 0; k < 30 && s.hand === 1; k++) s = P.move(s, s.turn, 'call');
  const won = i => s.show.players.find(x => x.p === i)?.won ?? 0;
  assert.equal(won(0), 300);                             // pot principal 3×100 pour les As
  assert.equal(won(1), 400);                             // pot annexe (2×200) pour les Rois
  assert.equal(won(0) + won(1) + won(2), 700);
});

test('Blackjack : valeurs, paiements, banque', () => {
  assert.equal(BJ.total(['AS', 'KH']), 21);
  assert.equal(BJ.total(['AS', 'AH', '9D']), 21);
  assert.equal(BJ.total(['KS', 'QH', '5D']), 25);
  let s = BJ.setup(2);
  s = BJ.move(s, 0, { bet: 100 });
  assert.equal(BJ.view(s, 1).bets[0], 'hidden');
  s = BJ.move(s, 1, { bet: 50 });
  assert.equal(s.phase, 'play');
  assert.equal(BJ.view(s, 0).dealer[1], 0);              // carte cachée de la banque
  s = { ...s, hands: [['TS', '9H'], ['TS', '6H']], dealer: ['TH', '7C'], deck: ['5D'], done: [false, false], turn: 0 };
  s = BJ.move(BJ.move(s, 0, 'stand'), 1, 'stand');
  assert.deepEqual(s.chips, [1100, 950]);                // 19 bat 17, 16 perd
});

// Dames : plateau vide + pièces choisies (1 pion blanc, 2 dame blanche, -1 pion noir).
const dames = (pieces, turn = 0) => { const board = Array(100).fill(null); for (const [i, v] of Object.entries(pieces)) board[i] = v; return { board, turn, quiet: 0, last: null, winner: null }; };

test('Dames : prise obligatoire et majoritaire, dame volante, promotion', () => {
  let s = dames({ 66: 1, 55: -1, 35: -1, 90: 1, 1: -1 });
  const ms = D.legalMoves(s);
  assert.ok(ms.every(m => m.taken.length === 2));         // double prise obligatoire
  assert.throws(() => D.move(s, 0, { from: 90, to: 81 }), /badMove/);
  s = D.move(s, 0, { from: 66, to: 26 });
  assert.deepEqual([s.board[55], s.board[35], s.board[26]], [null, null, 1]);
  s = dames({ 99: 2, 44: -1, 1: -1 });
  assert.ok(D.legalMoves(s).some(m => m.to === 33 && m.taken[0] === 44)); // la dame prend à distance
  s = D.move(dames({ 12: 1, 50: -1 }), 0, { from: 12, to: 1 });
  assert.equal(s.board[1], 2);                           // promotion
});

// Échecs : partie jouée en notation de cases.
const at = s => ['abcdefgh'.indexOf(s[0]) + (8 - +s[1]) * 8].map(x => x)[0];
const play = (s, ...moves) => moves.reduce((st, m) => C.move(st, st.turn, { from: at(m.slice(0, 2)), to: at(m.slice(2, 4)), promo: m[4] }), s);

test('Échecs : mat du berger, roque, prise en passant, promotion, pat', () => {
  let s = play(C.setup(), 'e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7');
  assert.deepEqual([s.winner, s.reason], [0, 'mate']);
  s = play(C.setup(), 'e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1');
  assert.deepEqual([s.board[at('g1')], s.board[at('f1')]], ['K', 'R']);
  assert.throws(() => play(C.setup(), 'e1g1'), /badMove/);
  s = play(C.setup(), 'e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6');
  assert.equal(s.board[at('d5')], null);                 // pion pris en passant
  const empty = Array(64).fill(null);
  s = { ...C.setup(), board: Object.assign([...empty], { [at('a7')]: 'P', [at('e1')]: 'K', [at('h8')]: 'k' }), castle: '' };
  s = play(s, 'a7a8N');
  assert.equal(s.board[at('a8')], 'N');
  s = play({ ...C.setup(), castle: '', board: Object.assign([...empty], { [at('a8')]: 'k', [at('c7')]: 'Q', [at('h1')]: 'K' }), turn: 0 }, 'h1g1');
  assert.deepEqual([s.winner, s.reason], ['draw', 'stalemate']);
});

import * as QS from '../../src/party/games/quisuisje.js';

test('Qui suis-je ? : questions, réponses, propositions tolérantes', () => {
  assert.ok(QS.matches("l'éléphant", { fr: 'éléphant', en: 'elephant' }));
  assert.ok(QS.matches('Brosse a dent', { fr: 'brosse à dents', en: 'toothbrush' }));
  assert.ok(QS.matches('girafe', { fr: 'girafe', en: 'giraffe' }) && !QS.matches('lapin', { fr: 'pin', en: 'pine' }));
  let s = { ...QS.setup(3), words: [{ fr: 'chat', en: 'cat' }, { fr: 'chien', en: 'dog' }, { fr: 'lion', en: 'lion' }] };
  assert.equal(QS.view(s, 0).words[0], null);              // son propre mot est caché
  s = QS.move(s, 0, { ask: 'Suis-je un animal ?' });
  assert.deepEqual(QS.waitingFor(s), [1, 2]);
  s = QS.move(QS.move(s, 1, { answer: 'yes' }), 2, { answer: 'yes' });
  assert.equal(s.phase, 'decide');
  s = QS.move(s, 0, { guess: 'Le chat' });
  assert.equal(s.found[0], 1);
  s = QS.move(s, 1, { guess: 'loup' });
  assert.deepEqual([s.turn, s.tried[1]], [2, ['loup']]);
  s = QS.move(s, 2, { guess: 'lion' });
  assert.equal(s.winner, 0);
});

test('Qui suis-je ? : nos propres mots, majorité de oui, nom de famille', () => {
  assert.ok(QS.matches('dicaprio', { fr: 'Leonardo DiCaprio', en: 'Leonardo DiCaprio', last: 1 }));
  let s = QS.setup(3, { cat: 'custom' });
  assert.deepEqual(QS.waitingFor(s), [0, 1, 2]);
  assert.throws(() => QS.move(s, 0, { words: [] }), /badWords/);
  s = QS.move(s, 0, { words: ['Tata Jeanine'] });
  assert.equal(QS.view(s, 1).subs[0], 1);                   // les mots des autres restent secrets
  s = QS.move(QS.move(s, 1, { words: ['Le chef'] }), 2, { words: ['Mon vélo'] });
  assert.equal(s.phase, 'ask');
  const by = { 'Tata Jeanine': 0, 'Le chef': 1, 'Mon vélo': 2 };
  assert.ok(s.words.every((w, i) => by[w.fr] !== i));       // personne n'a son propre mot
  s = QS.move(s, 0, { ask: 'Suis-je une personne ?' });
  s = QS.move(QS.move(s, 1, { answer: 'yes' }), 2, { answer: 'yes' });
  assert.equal(s.again, true);
  s = QS.move(s, 0, { ask: 'Suis-je de la famille ?' });     // on peut reposer une question
  s = QS.move(QS.move(s, 1, { answer: 'no' }), 2, { answer: 'yes' });
  assert.throws(() => QS.move(s, 0, { ask: 'Encore ?' }), /badMove/);
  for (let n = 2; n <= 10; n++) {                            // fantômes en mode « nos mots »
    let g = QS.setup(n, { cat: 'custom' }), k = 0;
    while (g.winner == null && k++ < 20000) { const p = QS.waitingFor(g)[0]; g = QS.move(g, p, QS.bot(QS.view(g, p), p)); }
    assert.notEqual(g.winner, null);
  }
});
