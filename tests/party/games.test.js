import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as ttt from '../../src/party/games/tictactoe.js';
import * as c4 from '../../src/party/games/connect4.js';

// Partie forcée à commencer par le joueur 0 (le vrai premier joueur peut être tiré au sort).
const play = (g, moves) => moves.reduce((s, m, i) => g.move(s, i % 2, m), { ...g.setup(2), turn: 0 });

test('morpion : victoire, nul, coups illégaux', () => {
  assert.equal(play(ttt, [0, 3, 1, 4, 2]).winner, 0);
  assert.equal(play(ttt, [0, 1, 2, 4, 3, 5, 7, 6, 8]).winner, 'draw');
  assert.throws(() => ttt.move(ttt.setup(), 1, 0), /notYourTurn/);
  assert.throws(() => play(ttt, [0, 0]), /invalidCell/);
});

test('4 en ligne : vertical, diagonale, colonne pleine', () => {
  assert.equal(play(c4, [0, 1, 0, 1, 0, 1, 0]).winner, 0);
  // diagonale montante du joueur 0 : (5,0) (4,1) (3,2) (2,3)
  assert.equal(play(c4, [0, 1, 1, 2, 2, 3, 2, 3, 3, 6, 3]).winner, 0);
  assert.throws(() => play(c4, [0, 0, 0, 0, 0, 0, 0]), /columnFull/);
});
