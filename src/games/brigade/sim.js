import { TILE } from './map.js';

// Simulation de Doodle Brigade (logique pure, testée dans tests/brigade.test.js).
// Le même code tournera chez l'hôte en multi : step(world, inputs, dt) fait avancer le monde.
//
// Entrées d'un joueur : { mx: -1..1 (déplacement), fly: bool (jetpack), aim: angle en radians }.
// Position d'un joueur = milieu de ses pieds (x, y).

export const P = {
  w: 14, h: 30, // boîte de collision
  run: 190, groundAccel: 1600, airAccel: 800,
  gravity: 950, maxFall: 560,
  thrust: 1900, maxRise: 280, // jetpack : plus fort que la gravité
  fuelUse: 0.38, fuelRegenGround: 0.7, fuelRegenAir: 0.12, // en "réservoirs" par seconde
};

export function createWorld(map) {
  return { map, players: new Map(), time: 0 };
}

export function addPlayer(world, id, spawnIndex = world.players.size) {
  const s = world.map.spawns[spawnIndex % world.map.spawns.length];
  const p = { id, x: s.x, y: s.y, vx: 0, vy: 0, fuel: 1, onGround: false, flying: false, aim: 0 };
  world.players.set(id, p);
  return p;
}

// La boîte du joueur chevauche-t-elle une tuile pleine ?
function hitsWall(map, x, y) {
  const i0 = Math.floor((x - P.w / 2) / TILE), i1 = Math.floor((x + P.w / 2 - 0.001) / TILE);
  const j0 = Math.floor((y - P.h) / TILE), j1 = Math.floor((y - 0.001) / TILE);
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (map.isSolid(i, j)) return true;
  return false;
}

// Déplace sur un axe puis recule jusqu'au contact. Les vitesses restent < 1 tuile par pas
// (560 px/s / 60 = 9 px < 20), donc pas de risque de traverser un mur.
function moveAxis(map, p, axis, d) {
  if (!d) return false;
  p[axis] += d;
  if (!hitsWall(map, p.x, p.y)) return false;
  const dir = Math.sign(d);
  if (axis === 'x') {
    const edge = dir > 0 ? p.x + P.w / 2 : p.x - P.w / 2;
    p.x = dir > 0 ? Math.floor(edge / TILE) * TILE - P.w / 2 : Math.ceil(edge / TILE) * TILE + P.w / 2;
  } else {
    p.y = dir > 0 ? Math.floor(p.y / TILE) * TILE : Math.ceil((p.y - P.h) / TILE) * TILE + P.h;
  }
  return true;
}

function stepPlayer(map, p, input, dt) {
  const { mx = 0, fly = false, aim = p.aim } = input ?? {};
  p.aim = aim;

  // Course : on accélère vers la vitesse visée (plus mollement en l'air).
  const target = Math.max(-1, Math.min(1, mx)) * P.run;
  const accel = (p.onGround ? P.groundAccel : P.airAccel) * dt;
  p.vx += Math.max(-accel, Math.min(accel, target - p.vx));

  // Jetpack
  p.flying = fly && p.fuel > 0;
  if (p.flying) {
    p.vy = Math.max(-P.maxRise, p.vy - P.thrust * dt);
    p.fuel = Math.max(0, p.fuel - P.fuelUse * dt);
  } else {
    p.fuel = Math.min(1, p.fuel + (p.onGround ? P.fuelRegenGround : P.fuelRegenAir) * dt);
  }
  p.vy = Math.min(P.maxFall, p.vy + P.gravity * dt);

  if (moveAxis(map, p, 'x', p.vx * dt)) p.vx = 0;
  const falling = p.vy > 0;
  const hitY = moveAxis(map, p, 'y', p.vy * dt);
  if (hitY) p.vy = 0;
  p.onGround = (hitY && falling) || (p.vy === 0 && hitsWall(map, p.x, p.y + 1));
}

// inputs : Map id -> entrées du joueur.
export function step(world, inputs, dt) {
  world.time += dt;
  for (const p of world.players.values()) stepPlayer(world.map, p, inputs.get(p.id), dt);
}
