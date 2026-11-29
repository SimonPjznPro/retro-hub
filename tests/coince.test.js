import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeLevel, COLS, NEED } from '../src/games/coince/levels.js';
import coince from '../src/games/coince/index.js';

// Générateur pseudo-aléatoire reproductible pour balayer beaucoup de niveaux.
const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('Mr. Squeeze : chaque niveau a exactement une cachette, loin du joueur', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const rand = lcg(seed);
    for (let stage = 1; stage <= 40; stage++) {
      const from = Math.floor(rand() * COLS);
      const lvl = makeLevel(stage, from, rand);
      const safe = lvl.floor.map((f, c) => c).filter((c) => lvl.ceil[c] - lvl.floor[c] >= NEED);
      assert.deepEqual(safe, [lvl.target]);
      assert.ok(Math.abs(lvl.target - from) >= 2);
      assert.ok(lvl.ceil.every((g, c) => g >= lvl.floor[c]));
      assert.ok(lvl.time >= 1.6 && lvl.time <= 5);
    }
  }
});

test('Mr. Squeeze : le niveau 1 est un tutoriel plat sans leurre', () => {
  const lvl = makeLevel(1, 4, lcg(7));
  assert.ok(lvl.floor.every((f) => f === 0));
  assert.equal(lvl.ceil.filter((g) => g > 0).length, 1);
});

// Joue une partie en simulation (sans écran) : faux core qui capture update() et les handlers.
function play(strategy) {
  const handlers = {};
  let update, over = null;
  const core = {
    ctx: null,
    on: (type, fn) => (handlers[type] = fn),
    sfx() {}, buzz() {},
    loop: { start: (u) => (update = u) },
    gameOver: (score) => (over = score),
  };
  const game = coince.create(core);
  game.start();
  for (let i = 0; i < 60 * 120 && over === null; i++) {
    strategy(game, handlers);
    update(1 / 60);
  }
  return over;
}

test('Mr. Squeeze : sans bouger, 2 écrasements puis game over avec 0 point', () => {
  assert.equal(play(() => {}), 0);
});

test('Mr. Squeeze : en allant dans la cachette, on enchaîne les niveaux', () => {
  // Va vers la cible pendant 5 niveaux, puis ne bouge plus : 5 points.
  const seen = new Set();
  const score = play((game, h) => {
    seen.add(game.level);
    if (seen.size > 5) return;
    if (game.col < game.level.target) h.right();
    else if (game.col > game.level.target) h.left();
  });
  assert.equal(score, 5);
});
