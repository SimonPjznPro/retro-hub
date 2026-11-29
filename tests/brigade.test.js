import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMap, TILE } from '../src/games/brigade/map.js';
import { createWorld, addPlayer, step, P } from '../src/games/brigade/sim.js';

const DT = 1 / 60;
function run(world, input, seconds) {
  const inputs = new Map([['a', input]]);
  for (let i = 0; i < seconds * 60; i++) step(world, inputs, DT);
}
function setup(x, y) {
  const world = createWorld(buildMap());
  const p = addPlayer(world, 'a');
  Object.assign(p, { x, y, vx: 0, vy: 0 });
  return { world, p };
}

test('Brigade : tous les points d\'apparition sont libres et posés sur du sol', () => {
  const map = buildMap();
  for (const s of map.spawns) {
    const world = createWorld(map);
    const p = addPlayer(world, 'a');
    Object.assign(p, s);
    run(world, {}, 0.5);
    assert.ok(p.onGround, `spawn ${s.x},${s.y} en l'air`);
    assert.equal(p.y, s.y, `spawn ${s.x},${s.y} : il tombe`);
  }
});

test('Brigade : on tombe et on atterrit pile sur le sol', () => {
  const { world, p } = setup(5 * TILE + 10, 20 * TILE);
  run(world, {}, 2);
  assert.equal(p.y, 31 * TILE);
  assert.ok(p.onGround);
  assert.equal(p.vy, 0);
});

test('Brigade : on ne traverse jamais un mur, même en fonçant', () => {
  const { world, p } = setup(18 * TILE, 31 * TILE); // muret en x = 20..22
  run(world, { mx: 1 }, 2);
  assert.ok(p.x + P.w / 2 <= 20 * TILE + 0.001, `x = ${p.x}`);
  const map = world.map;
  for (let i = 0; i < 600; i++) {
    step(world, new Map([['a', { mx: Math.sin(i / 7), fly: i % 90 < 50 }]]), DT);
    assert.ok(p.x > 0 && p.x < map.w && p.y > 0 && p.y <= map.h, 'sorti de la carte');
  }
});

test('Brigade : le jetpack fait monter, vide le réservoir, qui se recharge au sol', () => {
  const { world, p } = setup(5 * TILE + 10, 31 * TILE);
  const y0 = p.y;
  run(world, { fly: true }, 0.5);
  assert.ok(p.y < y0 - 40, 'monte');
  assert.ok(p.fuel < 1);
  run(world, { fly: true }, 4);
  assert.equal(p.fuel, 0, 'réservoir vide');
  run(world, {}, 3); // retombe puis recharge au sol
  assert.ok(p.onGround);
  assert.ok(p.fuel > 0.9, `recharge : ${p.fuel}`);
});

test('Brigade : le plafond arrête la montée', () => {
  const { world, p } = setup(28 * TILE, 12 * TILE); // sous la plateforme y = 8
  run(world, { fly: true }, 1);
  assert.ok(p.y - P.h >= 9 * TILE - 0.001, `tête en ${p.y - P.h}`);
});
