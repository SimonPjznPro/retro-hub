import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildMap, TILE, CRATE, EMPTY } from '../src/games/brigade/map.js';
import { createWorld, addPlayer, step, P } from '../src/games/brigade/sim.js';
import { WEAPONS, GRENADE, HEALS, explode } from '../src/games/brigade/combat.js';
import { botInput, newBrain } from '../src/games/brigade/bots.js';

const DT = 1 / 60;
const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
function run(world, inputs, seconds) {
  const map = inputs instanceof Map ? inputs : new Map([['a', inputs]]);
  for (let i = 0; i < seconds * 60; i++) step(world, map, DT);
}
function setup(x, y) {
  const world = createWorld(buildMap(), lcg(1));
  const p = addPlayer(world, 'a');
  Object.assign(p, { x, y, vx: 0, vy: 0 });
  return { world, p };
}

// ----- Physique -----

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
});

test('Brigade : on ne traverse jamais un mur, même en fonçant', () => {
  const { world, p } = setup(14 * TILE, 31 * TILE); // caisses en x = 17..19
  run(world, { mx: 1 }, 2);
  assert.ok(p.x + P.w / 2 <= 17 * TILE + 0.001, `x = ${p.x}`);
  for (let i = 0; i < 600; i++) {
    step(world, new Map([['a', { mx: Math.sin(i / 7), fly: i % 90 < 50 }]]), DT);
    assert.ok(p.x > 0 && p.x < world.map.w && p.y > 0 && p.y <= world.map.h, 'sorti de la carte');
  }
});

test('Brigade : les bottes font monter, vident le réservoir, qui se recharge au sol', () => {
  const { world, p } = setup(5 * TILE + 10, 31 * TILE);
  const y0 = p.y;
  run(world, { fly: true }, 0.5);
  assert.ok(p.y < y0 - 40, 'monte');
  run(world, { fly: true }, 4);
  assert.equal(p.fuel, 0, 'réservoir vide');
  run(world, {}, 3);
  assert.ok(p.onGround && p.fuel > 0.9, `recharge : ${p.fuel}`);
});

// ----- Combat -----

function duel() {
  const world = createWorld(buildMap(), lcg(2));
  const a = addPlayer(world, 'a'), b = addPlayer(world, 'b');
  Object.assign(a, { x: 3 * TILE, y: 31 * TILE }); // face à face sur le sol de gauche, sans obstacle
  Object.assign(b, { x: 13 * TILE, y: 31 * TILE });
  return { world, a, b };
}
const aimAt = (a, b) => Math.atan2(b.y - P.h * 0.6 - (a.y - P.h * 0.72), b.x - a.x);

test('Brigade : tirer sur quelqu\'un le blesse, puis l\'élimine, puis il réapparaît', () => {
  const { world, a, b } = duel();
  const inputs = new Map([['a', { aim: aimAt(a, b), fire: true }]]);
  run(world, inputs, 0.4);
  assert.ok(b.hp < 100, `pv ${b.hp}`);
  run(world, inputs, 3);
  assert.equal(a.kills, 1);
  assert.equal(b.deaths, 1);
  run(world, new Map(), 3);
  assert.ok(b.alive && b.hp === 100, 'réapparu en pleine forme');
});

test('Brigade : pas de régénération, mais les trousses de soin soignent (seulement les blessés)', () => {
  const world = createWorld(buildMap(), lcg(7));
  const p = addPlayer(world, 'a');
  Object.assign(p, { x: 36 * TILE + 10, y: 32 * TILE, hp: 100 }); // sur la grande trousse
  run(world, {}, 0.1);
  assert.equal(world.pickups.find((k) => k.item === 'bigkit' && k.x === 36 * TILE + 10).wait, 0, 'pas prise en pleine forme');
  p.hp = 20;
  run(world, {}, 0.1);
  assert.equal(p.hp, 20 + HEALS.bigkit.hp);
  Object.assign(p, { x: 5 * TILE, y: 31 * TILE, hp: 40 });
  run(world, {}, 10);
  assert.equal(p.hp, 40, 'pas de régénération');
});

test('Brigade : chargeur, recharge manuelle et automatique', () => {
  const world = createWorld(buildMap(), lcg(8));
  const p = addPlayer(world, 'a');
  Object.assign(p, { x: 5 * TILE, y: 31 * TILE, aim: Math.PI });
  run(world, { aim: Math.PI, fire: true }, 0.5);
  assert.ok(p.mag < WEAPONS.pistol.mag);
  run(world, { aim: Math.PI, reload: true }, WEAPONS.pistol.reload + 0.1);
  assert.equal(p.mag, WEAPONS.pistol.mag, 'rechargé');
  // Vide le chargeur en continu : la recharge se déclenche toute seule puis le tir reprend
  run(world, { aim: Math.PI, fire: true }, 12 * WEAPONS.pistol.rate + WEAPONS.pistol.reload + 0.5);
  assert.ok(p.mag > 0 && p.mag < WEAPONS.pistol.mag, 'a rechargé seul et retiré');
});

test('Brigade : une balle ne traverse pas un mur', () => {
  const world = createWorld(buildMap(), lcg(3));
  const a = addPlayer(world, 'a'), b = addPlayer(world, 'b');
  Object.assign(a, { x: 19 * TILE - 8, y: 31 * TILE }); // muret x = 20..22 entre les deux
  Object.assign(b, { x: 23 * TILE, y: 31 * TILE });
  Object.assign(a, { weapon: 'sniper', ammo: 5 });
  run(world, new Map([['a', { aim: aimAt(a, b), fire: true }]]), 2);
  assert.equal(b.hp, 100);
});

test('Brigade : les caisses cèdent sous les tirs et les explosions', () => {
  const world = createWorld(buildMap(), lcg(4));
  const { map } = world;
  assert.equal(map.tile(17, 30), CRATE);
  explode(world, 18 * TILE, 30 * TILE, GRENADE.blast, 'x');
  assert.equal(map.tile(17, 30), EMPTY);
  assert.equal(map.tile(18, 31), 1, 'les murs résistent');
  assert.ok(world.events.some((e) => e.type === 'crate'));
});

test('Brigade : ramasser une arme, vider ses munitions, revenir au pistolet', () => {
  const world = createWorld(buildMap(), lcg(5));
  const p = addPlayer(world, 'a');
  Object.assign(p, { x: 10 * TILE + 10, y: 31 * TILE }); // sur la mitraillette
  run(world, {}, 0.1);
  assert.equal(p.weapon, 'smg');
  assert.equal(p.mag + p.spare, WEAPONS.smg.mag * (1 + WEAPONS.smg.reloads));
  p.x = 4 * TILE; // s'écarte, sinon il reprend l'arme quand elle réapparaît
  run(world, { aim: Math.PI, fire: true }, 25); // 4 chargeurs + 3 recharges
  assert.equal(p.weapon, 'pistol');
});

test('Brigade : une grenade explose au bout de sa mèche, une par appui', () => {
  const { world, a, b } = duel();
  run(world, new Map([['a', { aim: -0.6, grenade: true }]]), 0.2);
  assert.equal(a.grenades, GRENADE.count - 1, 'maintenir n\'en lance qu\'une');
  assert.equal(world.grenades.length, 1);
  run(world, new Map(), GRENADE.fuse);
  assert.equal(world.grenades.length, 0);
  assert.ok(world.events.some((e) => e.type === 'boom'));
});

test('Brigade : une partie de bots se termine (10 éliminations) sans planter', () => {
  const world = createWorld(buildMap(), lcg(6));
  const brains = new Map();
  for (const id of ['b1', 'b2', 'b3', 'b4']) (addPlayer(world, id), brains.set(id, newBrain()));
  let t = 0;
  while (Math.max(...[...world.players.values()].map((p) => p.kills)) < 10 && t < 600) {
    const inputs = new Map([...brains].map(([id, br]) => [id, botInput(world, world.players.get(id), br, DT)]));
    step(world, inputs, DT);
    world.events.length = 0;
    t += DT;
  }
  assert.ok(t < 600, `partie interminable (${[...world.players.values()].map((p) => p.kills)})`);
});

// ----- Réseau -----
import { encode, updateView, cleanInput, DELAY } from '../src/games/brigade/netsync.js';
import { cleanLook, randomLook, DEFAULT_LOOK, PARTS, SLOTS } from '../src/games/brigade/look.js';

test('Brigade tenue : bornée, et transmise du client à tous par l’hôte', () => {
  assert.equal(cleanLook('9999'), SLOTS.map(([k]) => PARTS[k].length - 1).join(''));
  for (const bad of [null, 12, '12', 'abcd', '12345']) assert.equal(cleanLook(bad), DEFAULT_LOOK);
  const l = randomLook(lcg(3));
  assert.equal(cleanLook(l), l);
  const world = createWorld(buildMap(), lcg(1));
  addPlayer(world, 'a');
  step(world, new Map([['a', cleanInput({ l })]]), 0.016);
  const view = createWorld(buildMap());
  updateView(view, [{ ...JSON.parse(JSON.stringify(encode(world, [], null))), time: 0 }], 0, 'b');
  assert.equal(view.players.get('a').look, l);
});

test('Brigade réseau : une commande reçue est bornée et nettoyée', () => {
  assert.deepEqual(cleanInput({ mx: 99, aim: 'x', fly: 1, fire: 0, grenade: 'oui', hack: true }),
    { mx: 1, aim: undefined, fly: true, fire: false, grenade: true, reload: false, look: DEFAULT_LOOK });
  assert.deepEqual(cleanInput(null), {});
  assert.equal(cleanInput({ mx: -5 }).mx, -1);
});

test('Brigade réseau : instantané -> vue client (soi au présent, les autres interpolés)', () => {
  const world = createWorld(buildMap(), lcg(9));
  const a = addPlayer(world, 'a'), b = addPlayer(world, 'b');
  Object.assign(a, { x: 100, y: 620, vx: 0 });
  Object.assign(b, { x: 300, y: 620, weapon: 'sniper', mag: 3 });
  const s1 = { ...JSON.parse(JSON.stringify(encode(world, [], null))), time: 1000 };
  b.x = 340;
  world.pickups[0].wait = 5;
  const s2 = { ...JSON.parse(JSON.stringify(encode(world, [{ type: 'shot', x: 1, y: 2 }], 'a'))), time: 1050 };
  const view = createWorld(buildMap());
  updateView(view, [s1, s2], 1050 + DELAY - 25, 'a', 1.5);
  const vb = view.players.get('b');
  assert.equal(vb.x, 320, 'b affiché 100 ms dans le passé : à mi-chemin entre 300 et 340');
  assert.equal(vb.weapon, 'sniper');
  assert.equal(vb.mag, 3);
  assert.equal(view.players.get('a').aim, 1.5, 'sa propre visée est locale');
  assert.equal(view.pickups[0].wait, 1, 'objet pris');
  assert.equal(s2.w, 'a');
});
