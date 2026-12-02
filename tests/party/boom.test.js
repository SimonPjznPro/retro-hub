import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as B from '../../src/party/games/boom.js';

// Plateau vide (aucune propriété distribuée), le joueur 0 joue.
const base = (n = 3, extra = {}) => ({ ...B.setup(n), owner: Array(24).fill(null), ...extra });
const dice = (t, ...rolls) => { t.mock.restoreAll(); let k = 0; t.mock.method(Math, 'random', () => (rolls[k++ % rolls.length] - 1) / 6 + 0.01); };

test('Boom : achat, loyer, groupe complet, loyers doublés à mi-partie', t => {
  dice(t, 1, 1);                                                 // case 2 : Rue du Bazar (80)
  let s = B.move(base(), 0, 'roll');
  assert.equal(s.phase, 'buy');
  s = B.move(s, 0, 'buy');
  assert.deepEqual([s.owner[2], s.cash[0], s.turn], [0, 1420, 1]);
  s = B.move(s, 1, 'roll');
  assert.equal(s.cash[1], 1500 - 8);                             // 10 % du prix
  const own = { ...base(), owner: Object.assign(Array(24).fill(null), { 1: 1, 2: 1 }), level: Object.assign(Array(24).fill(0), { 2: 2 }) };
  assert.equal(B.rentOf(own, 2), 8 * 2 * 6);                     // groupe complet ×2, 2 bâtiments ×6
  assert.equal(B.rentOf({ ...own, round: 6 }, 2), 8 * 2 * 6 * 2); // 🔥 mi-partie
});

test('Boom : enchère éclair secrète', t => {
  dice(t, 1, 1);
  let s = B.move(B.move(base(), 0, 'roll'), 0, 'auction');
  assert.deepEqual(B.waitingFor(s), [0, 1, 2]);
  s = B.move(s, 2, { bid: 50 });
  assert.equal(B.view(s, 0).auction.bids[2], 'hidden');
  assert.throws(() => B.move(s, 2, { bid: 60 }), /notYourTurn/);
  s = B.move(B.move(s, 0, { bid: 30 }), 1, { bid: 50 });         // égalité 1/2 : le plus proche du joueur actif (1)
  assert.deepEqual([s.owner[2], s.cash[1], s.turn], [1, 1450, 1]);
});

test('Boom : construire, rachat forcé, cartes, duel', t => {
  const owner = Object.assign(Array(24).fill(null), { 1: 0, 2: 0, 4: 1 });
  let s = B.move(base(3, { owner }), 0, { build: 2 });
  assert.deepEqual([s.level[2], s.cash[0], s.phase], [1, 1460, 'roll']);
  assert.throws(() => B.move(s, 0, { build: 4 }), /cantBuild/);
  s = B.move(s, 0, { buyout: 4 });
  assert.deepEqual([s.owner[4], s.cash[0], s.cash[1]], [0, 1460 - 150, 1650]);
  s = B.move({ ...s, hands: [['steal', 'block', 'shield'], [], []] }, 0, { card: 'steal', target: 2 });
  assert.deepEqual([s.cash[0], s.cash[2]], [1410, 1400]);
  s = B.move(s, 0, { card: 'block', target: 1 });
  assert.throws(() => B.move(s, 0, { card: 'shield' }), /badMove/);
  dice(t, 3, 3);                                                 // case 6 : Duel
  s = B.move(s, 0, 'roll');
  assert.equal(s.phase, 'duel');
  dice(t, 5, 2);
  s = B.move(s, 0, { duel: 2 });
  assert.deepEqual([s.cash[0], s.cash[2], s.turn], [1510, 1300, 2]); // 1 bloqué : il passe son tour
});

test('Boom : bouclier, fin par ruine ou au dernier tour', t => {
  dice(t, 1, 1);
  const owner = Object.assign(Array(24).fill(null), { 2: 1 });
  let s = B.move(base(2, { owner, hands: [['shield'], []] }), 0, 'roll');
  assert.deepEqual([s.cash[0], s.hands[0]], [1500, []]);
  s = B.move(base(2, { owner, cash: [5, 1500] }), 0, 'roll');
  assert.equal(s.winner, 1);                                     // ruiné : fin immédiate
  dice(t, 2, 2);
  s = B.move(base(2, { round: 6, rounds: 6, turn: 1 }), 1, 'roll');
  assert.equal(s.phase, 'buy');
  s = B.move(s, 1, 'buy');
  assert.deepEqual([s.phase, s.winner], ['done', 0]);            // dernier tour terminé : le plus riche gagne
});
