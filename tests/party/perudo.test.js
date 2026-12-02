import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, move, view, isRaise } from '../../src/party/games/perudo.js';

test('perudo : surenchères', () => {
  assert.ok(isRaise({ q: 3, f: 4 }, [3, 5], false));
  assert.ok(isRaise({ q: 3, f: 4 }, [4, 2], false));
  assert.ok(!isRaise({ q: 3, f: 4 }, [3, 3], false));
  assert.ok(isRaise({ q: 5, f: 4 }, [3, 1], false));   // vers les Pacos : moitié arrondie au-dessus
  assert.ok(!isRaise({ q: 5, f: 4 }, [2, 1], false));
  assert.ok(isRaise({ q: 2, f: 1 }, [5, 3], false));   // depuis les Pacos : double + 1
  assert.ok(!isRaise({ q: 2, f: 1 }, [4, 3], false));
  assert.ok(!isRaise(null, [2, 1], false));            // pas d'ouverture sur les Pacos
  assert.ok(isRaise(null, [2, 1], true));
});

test('perudo : dudo, calza, élimination, info cachée', () => {
  const s = { ...setup(2), dice: [[1, 3, 3, 5, 6], [3, 2, 2, 2, 2]] }; // trois 3 + un joker = 4
  assert.throws(() => move(s, 0, 'dudo'), /noBidYet/);
  assert.throws(() => move(s, 0, { bid: [1, 1] }), /noPacosOpen/);
  const a = move(s, 0, { bid: [4, 3] });
  assert.equal(a.turn, 1);
  const dudo = move(a, 1, 'dudo');                       // l'enchère tient : le douteur perd
  assert.deepEqual(dudo.dice.map(d => d.length), [5, 4]);
  assert.equal(dudo.turn, 1);
  const calza = move(a, 1, 'calza');                     // exact : gain plafonné à 5
  assert.deepEqual(calza.dice.map(d => d.length), [5, 5]);
  const b = move(a, 1, { bid: [5, 3] });
  assert.deepEqual(move(b, 0, 'dudo').dice.map(d => d.length), [5, 4]); // bluff démasqué

  const end = move({ ...s, dice: [[2], [3]], bid: { q: 2, f: 2, by: 1 }, turn: 0 }, 0, 'dudo');
  assert.equal(end.winner, 0);

  assert.deepEqual(view(s, 0).dice[1], [0, 0, 0, 0, 0]);
  assert.deepEqual(view(s, 0).dice[0], s.dice[0]);
});

test('perudo : palifico', () => {
  const s = { ...setup(2), dice: [[4, 4], [1, 5]], bid: { q: 3, f: 4, by: 1 }, turn: 0 };
  const p = move(s, 0, 'dudo'); // 4,4 + joker = 3 : joueur 0 perd -> 1 dé -> palifico
  assert.equal(p.palifico, true);
  assert.equal(p.turn, 0);
  const o = move(p, 0, { bid: [1, 1] });                 // en palifico on peut ouvrir sur les 1
  assert.throws(() => move(o, 1, { bid: [2, 3] }), /palificoFace/);
});
