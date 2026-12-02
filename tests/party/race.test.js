import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setup, move, view, RACERS } from '../../src/party/games/race.js';

// États de base créés avant tout dé forcé (setup mélange la pioche avec Math.random).
const BASE = { simple: setup(6, { track: 'simple' }), wild: setup(6, { track: 'wild' }) };
// Course en cours : ids = coureurs, pos = positions ; le joueur 0 joue.
const race = (ids, pos, track = 'simple', extra = {}) => ({
  ...structuredClone(BASE[track]), points: ids.map(() => 0), picks: ids.map(() => null), phase: 'race', turn: 0,
  racers: ids.map((id, i) => ({ id, pos: pos[i], tripped: false, place: null, turns: 0, used: false })), ...extra,
});
// Force les prochains dés (dans l'ordre).
const dice = (t, ...rolls) => { t.mock.restoreAll(); let k = 0; t.mock.method(Math, 'random', () => (rolls[k++ % rolls.length] - 1) / 6 + 0.01); };
const roll = s => move(s, 0, 'roll');
const pos = s => s.racers.map(r => r.pos);
const turns = (s, n) => { s.racers[0].turns = n; return s; };

test('30 coureurs, distribution des mains, choix dans sa main', () => {
  assert.equal(Object.keys(RACERS).length, 30);
  const s = setup(6, { races: '4' });
  assert.ok(s.hands.every(h => h.length === 5 && new Set(h).size === 5));
  assert.equal(new Set(s.hands.flat()).size, 30);                 // 6×5 = 30 : aucun doublon
  assert.ok(setup(6, { races: '5' }).hands.every(h => new Set(h).size === 6));
  assert.throws(() => setup(2, { races: '9' }), /badOption/);
  const other = Object.keys(RACERS).find(id => !s.hands[0].includes(id));
  assert.throws(() => move(s, 0, { pick: other }), /notAvailable/);
  let p = move(s, 1, { pick: s.hands[1][0] });
  assert.equal(view(p, 0).picks[1], 'hidden');
  assert.ok(view(p, 0).hands[1].every(x => x === 'hidden'));
});

test('points selon la course, fin de partie au nombre de courses choisi', t => {
  dice(t, 6);
  let s = race(['steady', 'steady'], [27, 27], 'simple', { race: 2, races: 3 });
  s = move(roll(s), 1, 'roll');
  assert.deepEqual(s.points, [5, 3]);                              // 3e course : 2+3 et 3
  assert.equal(s.winner, 0);
});

test('pouvoirs de dé', t => {
  dice(t, 5, 2); assert.equal(roll(race(['rocket', 'turtle'], [0, 0])).racers[0].pos, 5);
  dice(t, 4, 4); assert.equal(roll(race(['rocket', 'turtle'], [3, 0])).racers[0].pos, 1);
  dice(t, 6); assert.equal(roll(race(['turtle', 'turtle'], [0, 0])).racers[0].pos, 3);
  assert.equal(roll(race(['mime', 'turtle'], [0, 0], 'simple', { lastRoll: 5 })).racers[0].pos, 5);
  dice(t, 3); assert.equal(roll(race(['sleeper', 'turtle'], [0, 0])).racers[0].pos, 0);
  assert.equal(roll(turns(race(['sleeper', 'turtle'], [0, 0]), 1)).racers[0].pos, 5);
  dice(t, 4); assert.equal(roll(race(['kangaroo', 'turtle'], [0, 0])).racers[0].pos, 6);
  dice(t, 6, 6, 2); assert.equal(roll(race(['clover', 'turtle'], [0, 0])).racers[0].pos, 14);
  dice(t, 1); assert.equal(roll(race(['steady', 'turtle'], [0, 0])).racers[0].pos, 3);
  dice(t, 6); assert.equal(roll(race(['steady', 'turtle'], [0, 0])).racers[0].pos, 4);
  dice(t, 3); assert.equal(roll(race(['coin', 'turtle'], [0, 0])).racers[0].pos, 6);
  dice(t, 4); assert.equal(roll(race(['coin', 'turtle'], [0, 0])).racers[0].pos, 2);
  dice(t, 3); assert.equal(roll(race(['bee', 'turtle'], [0, 0])).racers[0].pos, 5);
  assert.equal(roll(turns(race(['bee', 'turtle'], [0, 0]), 1)).racers[0].pos, 2);
  assert.equal(roll(turns(race(['clockmaker', 'turtle'], [0, 0]), 1)).racers[0].pos, 6);
  dice(t, 1); assert.equal(roll(turns(race(['mushroom', 'turtle'], [0, 0]), 2)).racers[0].pos, 3);
  dice(t, 5, 5);
  let g = roll(race(['gambler', 'turtle'], [0, 0]));
  assert.deepEqual([g.racers[0].pos, g.racers[0].tripped], [10, true]);
  dice(t, 2, 3); assert.equal(roll(race(['gambler', 'turtle'], [0, 0])).racers[0].tripped, false);
  dice(t, 1);
  g = roll(race(['rabbit', 'turtle'], [0, 0]));
  assert.deepEqual([g.racers[0].pos, g.racers[0].tripped], [2, true]);
  assert.equal(roll(race(['snail', 'turtle', 'turtle'], [0, 3, 4])).racers[0].pos, 4);  // 2 + 2 devant
  assert.equal(roll(race(['snail', 'turtle', 'turtle'], [10, 30, 4], 'simple')).racers[0].pos, 13); // l'arrivé compte
});

test('pouvoirs de position', t => {
  dice(t, 2);
  assert.equal(roll(race(['chaser', 'turtle'], [0, 5])).racers[0].pos, 5);              // seul dernier : +3
  assert.equal(roll(race(['chaser', 'turtle'], [5, 5])).racers[0].pos, 7);
  dice(t, 1);
  assert.equal(roll(race(['wolf', 'turtle'], [0, 2])).racers[0].pos, 3);
  assert.deepEqual(pos(roll(race(['ufo', 'turtle'], [0, 5]))), [16, 5]);
  assert.deepEqual(pos(roll(race(['tornado', 'turtle', 'turtle', 'turtle'], [0, 3, 7, 10]))), [1, 7, 3, 10]);
  assert.deepEqual(pos(roll(race(['dragon', 'turtle'], [5, 5]))), [6, 2]);
  assert.deepEqual(pos(roll(race(['dragon', 'zen'], [5, 5]))), [6, 5]);                  // zen insensible
  dice(t, 3);
  assert.deepEqual(pos(roll(race(['elephant', 'turtle'], [0, 4]))), [4, 5]);
  assert.equal(roll(race(['banker', 'turtle', 'turtle'], [0, 1, 2])).points[0], 1);
  dice(t, 6);
  assert.deepEqual(pos(roll(race(['firecracker', 'turtle', 'turtle'], [5, 6, 9]))), [11, 4, 9]);
});

test('pouvoirs qui réagissent aux autres', t => {
  dice(t, 3);
  assert.equal(roll(race(['turtle', 'blackcat'], [0, 4])).racers[0].tripped, true);
  assert.equal(roll(race(['zen', 'blackcat'], [0, 4])).racers[0].tripped, false);
  dice(t, 4);
  const pp = roll(race(['pickpocket', 'turtle'], [0, 4], 'simple', { points: [0, 2] }));
  assert.deepEqual(pp.points, [1, 1]);
  dice(t, 6);
  assert.deepEqual(pos(roll(race(['steady', 'fan', 'turtle'], [28, 2, 0]))), [30, 5, 0]);
});

test('cases spéciales et pouvoirs liés', t => {
  dice(t, 2);
  assert.equal(roll(race(['bulldozer', 'turtle'], [13, 0], 'wild')).racers[0].pos, 15);  // ⏪ sans effet
  assert.equal(roll(race(['surfer', 'turtle'], [17, 0], 'wild')).racers[0].pos, 24);     // ⏩ +5
  assert.equal(roll(race(['surfer', 'turtle'], [13, 0], 'wild')).racers[0].pos, 11);     // ⏪ −4
  dice(t, 4);
  assert.equal(roll(race(['knight', 'turtle'], [5, 0], 'wild')).racers[0].tripped, false);
  const sw = roll(race(['sweeper', 'turtle'], [0, 0], 'wild'));
  assert.equal(sw.racers[0].pos, 4);
  assert.deepEqual(sw.cleared, ['0:4']);
  dice(t, 3);
  assert.equal(move({ ...sw, turn: 1, racers: sw.racers.map((r, i) => (i ? { ...r, id: 'steady', pos: 1 } : r)) }, 1, 'roll').racers[1].pos, 4); // ⏩ effacé
});
