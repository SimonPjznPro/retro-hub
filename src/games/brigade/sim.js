import { TILE, PICKUPS } from './map.js';
import { P, stepBody } from './physics.js';
import { WEAPONS, GRENADE, fire, throwGrenade, stepBullets, stepGrenades, stepPickups } from './combat.js';

export { P } from './physics.js';

// Simulation de Doodle Brigade (logique pure, testée dans tests/brigade.test.js).
// Le même code tournera chez l'hôte en multi : step(world, inputs, dt) fait avancer le monde.
//
// Entrées d'un joueur : { mx: -1..1, fly: bool (bottes), aim: angle (rad), fire: bool, grenade: bool }.
// world.events : ce qui s'est passé (tirs, explosions, morts…), à vider par l'affichage.
const HP = 100, REGEN_DELAY = 3, REGEN = 12;

export function createWorld(map, rand = Math.random) {
  return {
    map, rand, time: 0,
    players: new Map(), bullets: [], grenades: [], events: [],
    pickups: PICKUPS.map(([i, j, weapon]) => ({ x: i * TILE + TILE / 2, y: j * TILE, weapon, wait: 0 })),
  };
}

function reset(p, spawn) {
  Object.assign(p, {
    x: spawn.x, y: spawn.y, vx: 0, vy: 0, fuel: 1, onGround: false, flying: false,
    hp: HP, alive: true, respawn: 0, hurt: 0, lastHit: -99,
    weapon: 'pistol', ammo: WEAPONS.pistol.ammo, cool: 0, grenades: GRENADE.count, grenadeHeld: false,
  });
}

export function addPlayer(world, id, spawnIndex = world.players.size) {
  const p = { id, aim: 0, dir: 1, kills: 0, deaths: 0 };
  reset(p, world.map.spawns[spawnIndex % world.map.spawns.length]);
  world.players.set(id, p);
  return p;
}

// Réapparition au point le plus éloigné des adversaires vivants.
function bestSpawn(world, p) {
  const others = [...world.players.values()].filter((q) => q !== p && q.alive);
  const score = (s) => Math.min(Infinity, ...others.map((q) => Math.hypot(q.x - s.x, q.y - s.y)));
  return world.map.spawns.reduce((a, b) => (score(b) > score(a) ? b : a));
}

function stepPlayer(world, p, input, dt) {
  if (!p.alive) {
    if ((p.respawn -= dt) <= 0) {
      reset(p, bestSpawn(world, p));
      world.events.push({ type: 'spawn', id: p.id, x: p.x, y: p.y });
    }
    return;
  }
  p.aim = input.aim ?? p.aim;
  stepBody(world.map, p, input, dt);
  p.hurt = Math.max(0, p.hurt - dt);
  if (world.time - p.lastHit > REGEN_DELAY) p.hp = Math.min(HP, p.hp + REGEN * dt);

  p.cool -= dt;
  if (input.fire && p.cool <= 0) fire(world, p);
  // Grenade : une par appui (il faut relâcher pour relancer)
  if (input.grenade && !p.grenadeHeld && p.grenades > 0) throwGrenade(world, p);
  p.grenadeHeld = !!input.grenade;
  // Tombé hors de la carte (ne devrait pas arriver) : on le remet en jeu
  if (p.y > world.map.h + 100) reset(p, bestSpawn(world, p));
}

// inputs : Map id -> entrées du joueur.
export function step(world, inputs, dt) {
  world.time += dt;
  for (const p of world.players.values()) stepPlayer(world, p, inputs.get(p.id) ?? {}, dt);
  stepBullets(world, dt);
  stepGrenades(world, dt);
  stepPickups(world, dt);
}
