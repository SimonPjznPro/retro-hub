import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../../src/party/games/encore.js';
import * as M from '../../src/party/games/memoryplus.js';

// Encore ! : état de manche avec un paquet choisi (la dernière carte du tableau est piochée en premier).
const enc = (hands, deck, extra = {}) => ({ ...E.setup(hands.length), hands, deck, ...extra });

test('Encore ! : paquet de 94 cartes et score', () => {
  const d = E.deck();
  assert.equal(d.length, 94);
  assert.equal(d.filter(c => c === 12).length, 12);
  assert.equal(d.filter(c => c === 0).length, 1);
  assert.equal(E.score([3, 5, 'x2', '+4']), 20);
});

test('Encore ! : doublon, seconde chance, stop et fin de manche', () => {
  let s = E.move(enc([[5], []], [5]), 0, 'draw');
  assert.equal(s.status[0], 'bust');
  s = E.move(enc([[5, 'chance'], []], [5]), 0, 'draw');
  assert.deepEqual([s.status[0], s.hands[0]], ['in', [5]]);
  s = E.move(enc([[5, 7], [3]], [], { status: ['in', 'stop'] }), 0, 'stop');
  assert.deepEqual([s.scores, s.round, s.turn], [[12, 3], 2, 1]); // manche finie, le joueur suivant commence
  assert.throws(() => E.move(enc([[], []], [1]), 1, 'draw'), /notYourTurn/);
});

test('Encore ! : Bloque, Pioche ! et victoire à 200', () => {
  let s = E.move(enc([[], [4], []], ['freeze']), 0, 'draw');
  assert.deepEqual(E.waitingFor(s), [0]);
  assert.throws(() => E.move(s, 1, { target: 1 }), /notYourTurn/);
  s = E.move(s, 0, { target: 1 });
  assert.deepEqual([s.status[1], s.turn], ['frozen', 2]);
  s = E.move(enc([[], ['chance'], []], ['freeze']), 0, 'draw');
  s = E.move(s, 0, { target: 1 });
  assert.deepEqual([s.status[1], s.hands[1]], ['in', []]); // la seconde chance absorbe le Bloque
  s = E.move(enc([[], [], []], [9, 2, 1, 'flip3']), 0, 'draw');
  s = E.move(s, 0, { target: 2 });
  assert.deepEqual(s.hands[2], [1, 2, 9]);
  s = E.move(enc([[], [9]], ['freeze'], { status: ['in', 'stop'], scores: [0, 195] }), 0, 'draw'); // seule cible : soi-même
  assert.equal(s.winner, 1);
});

// Memory+ : mains et table choisies.
const mem = (hands, table) => ({ ...M.setup(hands.length), hands, table, turn: 0 });

test('Memory+ : distribution', () => {
  const s = M.setup(4);
  assert.equal(s.hands.flat().length + s.table.length, 36);
  assert.ok(s.hands.every(h => h.every((v, i) => !i || h[i - 1] <= v)));
  assert.ok(M.view(s, 1).hands[0].every(v => v === 0));
});

test('Memory+ : raté, trio, extrémités et victoire', () => {
  let s = mem([[2, 5, 9], [2, 4]], [2, 6, 7]);
  s = M.move(s, 0, { player: 0, end: 'low' });
  s = M.move(s, 0, { player: 1, end: 'low' });
  assert.equal(s.turn, 0);                                   // paire : on continue
  assert.throws(() => M.move(s, 0, { table: 9 }), /badCard/);
  s = M.move(s, 0, { table: 0 });
  assert.deepEqual([s.trios[0], s.hands, s.table, s.turn], [[2], [[5, 9], [4]], [null, 6, 7], 1]);
  s = M.move(s, 1, { player: 0, end: 'high' });
  s = M.move(s, 1, { table: 1 });
  assert.deepEqual([s.recent.at(-1).ok, s.up, s.turn], [false, [], 0]); // raté : tout est recaché
  s = mem([[7, 7], [1]], [7]);
  for (const mv of [{ player: 0, end: 'low' }, { player: 0, end: 'low' }, { table: 0 }]) s = M.move(s, 0, mv);
  assert.equal(s.winner, 0);                                 // trio de 7h
});
