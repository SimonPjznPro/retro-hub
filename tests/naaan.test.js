import { test } from 'node:test';
import assert from 'node:assert/strict';
import { HAZ, hits, done, zone, levelParams, spawnRain, spawnFloor, PRESS_X, DEATH_X } from '../src/games/naaan/hazards.js';
import naaan from '../src/games/naaan/index.js';

const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;

test('Mr. Nope : un danger ne touche qu\'après son avertissement, et seulement dans sa zone', () => {
  const bug = { kind: 'bug', x: 300, t: HAZ.bug.warn - 0.01 };
  assert.equal(hits(bug, 300), false);
  bug.t = HAZ.bug.warn + 0.01;
  assert.equal(hits(bug, 300), true);
  assert.equal(hits(bug, 300 + HAZ.bug.w), false);
  bug.t = 5;
  assert.ok(done(bug));
  const arc = { kind: 'arc', t: HAZ.arc.warn + 0.1 };
  assert.equal(hits(arc, PRESS_X), true, 'l\'arc protège le bouton');
  assert.equal(hits(arc, 400), false);
});

test('Mr. Nope : la pluie balaie le tapis entre le bouton et les pics', () => {
  const rain = spawnRain(lcg(1));
  assert.equal(rain.length, 6);
  for (const h of rain) {
    const [a, b] = zone(h);
    assert.ok(a >= PRESS_X - 30 && b <= DEATH_X);
  }
});

test('Mr. Nope : une portion électrifiée laisse toujours de la place pour reculer', () => {
  const rand = lcg(9);
  for (let px = PRESS_X; px <= DEATH_X; px += 5) {
    for (let i = 0; i < 20; i++) {
      const f = spawnFloor(px, rand);
      if (!f) continue; // pas de place : rien n'apparaît
      const [a, b] = zone(f);
      assert.ok(px + 8 < a - 50 || px - 8 > b + 50, `trop près du joueur en ${px}`);
      assert.ok(a >= 70 + HAZ.arc.w + 60, 'dans la zone de repli de l\x27arc');
    }
  }
});

test('Mr. Nope : les niveaux accélèrent', () => {
  assert.ok(levelParams(5).conveyor > levelParams(0).conveyor);
  assert.ok(levelParams(5).bugEvery < levelParams(0).bugEvery);
  assert.equal(levelParams(0).arcEvery, Infinity);
});

// Partie simulée avec un hasard reproductible.
function play(bot, seed = 1) {
  const random = Math.random;
  Math.random = lcg(seed);
  try {
    let update, over = null, calls = 0;
    const core = {
      ctx: null, input: { held: false }, on() {}, sfx() {}, buzz() {},
      loop: { start: (u) => (update = u) }, gameOver: (s) => ((over = s), calls++),
    };
    const game = naaan.create(core);
    game.start();
    for (let i = 0; i < 60 * 600 && over === null; i++) {
      core.input.held = bot(game);
      update(1 / 60);
    }
    for (let i = 0; i < 120; i++) update(1 / 60);
    assert.ok(calls <= 1, 'gameOver appelé plusieurs fois');
    return over;
  } finally {
    Math.random = random;
  }
}

test('Mr. Nope : sans rien faire, le tapis mène aux pics (0 point)', () => {
  assert.equal(play(() => false), 0);
});

test('Mr. Nope : un bot qui fonce au bouton et recule devant les dangers passe des niveaux', () => {
  // Anticipe : court vers le bouton sauf si, en courant, il serait touché dans les 0,8 s
  // qui viennent ; dans ce cas il se laisse emporter (si ça, au moins, est sûr).
  const bot = (game) => {
    const p = levelParams(0);
    const safe = (v) => {
      for (let s = 0; s <= 0.8; s += 0.05) {
        const x = Math.max(PRESS_X, game.x + v * s); // bloqué par le bouton
        if (game.hazards.some((h) => hits({ ...h, t: h.t + s }, x))) return false;
      }
      return true;
    };
    return safe(p.conveyor - p.run) || !safe(p.conveyor);
  };
  const scores = [1, 2, 3, 4, 5].map((seed) => play(bot, seed));
  assert.ok(scores.every((s) => s !== null), `parties infinies : ${scores}`);
  assert.ok(Math.max(...scores) >= 2, `scores ${scores}`);
});
