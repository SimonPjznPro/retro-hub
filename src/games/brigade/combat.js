import { TILE, EMPTY, CRATE } from './map.js';
import { P } from './physics.js';

// Armes, projectiles, grenades, explosions, dégâts (logique pure).
// Tout ce qui doit se voir ou s'entendre est signalé dans world.events.

// ammo -1 = infini. life = durée de vie d'une balle (donc portée = speed x life).
export const WEAPONS = {
  pistol: { name: 'Pistolet', dmg: 16, rate: 0.32, speed: 760, spread: 0.03, pellets: 1, ammo: -1, life: 0.9, len: 9 },
  smg: { name: 'Mitraillette', dmg: 8, rate: 0.085, speed: 820, spread: 0.09, pellets: 1, ammo: 45, life: 0.7, len: 13 },
  shotgun: { name: 'Fusil à pompe', dmg: 11, rate: 0.8, speed: 700, spread: 0.3, pellets: 6, ammo: 8, life: 0.3, len: 15, kick: 120 },
  sniper: { name: 'Sniper', dmg: 75, rate: 1.3, speed: 1500, spread: 0, pellets: 1, ammo: 5, life: 1.2, len: 21 },
  bazooka: { name: 'Bazooka', dmg: 0, rate: 1.3, speed: 380, spread: 0.02, pellets: 1, ammo: 3, life: 3, len: 19, kick: 160, blast: { r: 65, dmg: 75 } },
};
export const GRENADE = { fuse: 1.8, speed: 430, count: 3, blast: { r: 75, dmg: 85 } };
const PICKUP_RESPAWN = 12;

// Point de départ des tirs : au bout de l'arme.
export const shoulder = (p) => ({ x: p.x, y: p.y - P.h * 0.72 });
export function muzzle(p) {
  const s = shoulder(p), len = 14 + WEAPONS[p.weapon].len;
  return { x: s.x + Math.cos(p.aim) * len, y: s.y + Math.sin(p.aim) * len };
}

const inBox = (p, x, y, pad = 2) =>
  x > p.x - P.w / 2 - pad && x < p.x + P.w / 2 + pad && y > p.y - P.h - 6 && y < p.y + pad;

export function damage(world, target, dmg, ownerId) {
  if (!target.alive || dmg <= 0) return;
  target.hp -= dmg;
  target.hurt = 0.15;
  target.lastHit = world.time;
  if (target.hp > 0) return;
  target.alive = false;
  target.hp = 0;
  target.respawn = 2.5;
  target.deaths++;
  const killer = world.players.get(ownerId);
  if (killer && killer !== target) killer.kills++;
  world.events.push({ type: 'death', id: target.id, by: ownerId, x: target.x, y: target.y - P.h / 2 });
}

// Casse une caisse (si c'en est une). Renvoie true si la tuile bloque le projectile.
function hitTile(world, i, j, dmg) {
  const { map } = world;
  if (!map.isSolid(i, j)) return false;
  if (map.tile(i, j) === CRATE) {
    const k = j * map.cols + i;
    map.hp[k] -= dmg;
    if (map.hp[k] <= 0) {
      map.tiles[k] = EMPTY;
      world.events.push({ type: 'crate', x: i * TILE + TILE / 2, y: j * TILE + TILE / 2 });
    }
  }
  return true;
}

export function explode(world, x, y, blast, ownerId) {
  world.events.push({ type: 'boom', x, y, r: blast.r });
  for (const p of world.players.values()) {
    if (!p.alive) continue;
    const dx = p.x - x, dy = p.y - P.h / 2 - y, d = Math.hypot(dx, dy);
    if (d > blast.r) continue;
    const k = 1 - d / blast.r;
    // Souffle : projette le soldat (on peut s'en servir pour sauter loin, à ses risques)
    p.vx += (dx / (d || 1)) * 420 * k;
    p.vy += (dy / (d || 1)) * 420 * k - 120 * k;
    damage(world, p, blast.dmg * k * (p.id === ownerId ? 0.5 : 1), ownerId);
  }
  const r = Math.ceil(blast.r / TILE);
  const ci = Math.floor(x / TILE), cj = Math.floor(y / TILE);
  for (let j = cj - r; j <= cj + r; j++) {
    for (let i = ci - r; i <= ci + r; i++) {
      if (Math.hypot(i * TILE + TILE / 2 - x, j * TILE + TILE / 2 - y) < blast.r) hitTile(world, i, j, 999);
    }
  }
}

export function fire(world, p) {
  const kind = p.weapon, w = WEAPONS[kind];
  const m = muzzle(p);
  for (let k = 0; k < w.pellets; k++) {
    const a = p.aim + (world.rand() - 0.5) * w.spread * 2;
    world.bullets.push({ x: m.x, y: m.y, vx: Math.cos(a) * w.speed, vy: Math.sin(a) * w.speed, life: w.life, owner: p.id, weapon: p.weapon });
  }
  if (w.kick) {
    p.vx -= Math.cos(p.aim) * w.kick;
    p.vy -= Math.sin(p.aim) * w.kick;
  }
  p.cool = w.rate;
  if (p.ammo > 0 && --p.ammo === 0) {
    p.weapon = 'pistol';
    p.ammo = -1;
  }
  world.events.push({ type: 'shot', x: m.x, y: m.y, aim: p.aim, weapon: kind });
}

export function throwGrenade(world, p) {
  const s = shoulder(p);
  world.grenades.push({
    x: s.x, y: s.y, owner: p.id, fuse: GRENADE.fuse,
    vx: Math.cos(p.aim) * GRENADE.speed + p.vx * 0.5, vy: Math.sin(p.aim) * GRENADE.speed + p.vy * 0.5,
  });
  p.grenades--;
  world.events.push({ type: 'throw', x: s.x, y: s.y });
}

// Balles : avancent par petits pas (une balle de sniper fait 25 px par image) pour ne rien traverser.
export function stepBullets(world, dt) {
  world.bullets = world.bullets.filter((b) => {
    const w = WEAPONS[b.weapon];
    b.life -= dt;
    const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 6);
    for (let s = 0; s < steps; s++) {
      b.x += (b.vx * dt) / steps;
      b.y += (b.vy * dt) / steps;
      const target = [...world.players.values()].find((p) => p.alive && p.id !== b.owner && inBox(p, b.x, b.y));
      if (target || hitTile(world, Math.floor(b.x / TILE), Math.floor(b.y / TILE), w.dmg)) {
        if (w.blast) explode(world, b.x, b.y, w.blast, b.owner);
        else {
          if (target) damage(world, target, w.dmg, b.owner);
          world.events.push({ type: target ? 'hit' : 'impact', x: b.x, y: b.y });
        }
        return false;
      }
    }
    if (b.life <= 0 && w.blast) explode(world, b.x, b.y, w.blast, b.owner);
    return b.life > 0;
  });
}

// Grenades : rebondissent sur les murs, explosent au bout de la mèche.
export function stepGrenades(world, dt) {
  const { map } = world;
  world.grenades = world.grenades.filter((g) => {
    g.vy += 950 * dt;
    for (const axis of ['x', 'y']) {
      const v = axis === 'x' ? 'vx' : 'vy';
      g[axis] += g[v] * dt;
      if (map.isSolid(Math.floor(g.x / TILE), Math.floor(g.y / TILE))) {
        g[axis] -= g[v] * dt;
        if (Math.abs(g[v]) > 80) world.events.push({ type: 'bounce', x: g.x, y: g.y });
        g[v] *= -0.45;
        g[axis === 'x' ? 'vy' : 'vx'] *= 0.8;
      }
    }
    g.fuse -= dt;
    if (g.fuse > 0) return true;
    explode(world, g.x, g.y, GRENADE.blast, g.owner);
    return false;
  });
}

export function stepPickups(world, dt) {
  for (const k of world.pickups) {
    if (k.wait > 0) {
      k.wait -= dt;
      continue;
    }
    const p = [...world.players.values()].find((q) => q.alive && inBox(q, k.x, k.y - 8, 6));
    if (!p) continue;
    p.weapon = k.weapon;
    p.ammo = WEAPONS[k.weapon].ammo;
    k.wait = PICKUP_RESPAWN;
    world.events.push({ type: 'pickup', id: p.id, weapon: k.weapon, x: k.x, y: k.y });
  }
}
