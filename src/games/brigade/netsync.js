import { WEAPON_KEYS } from './combat.js';
import { interpolate } from '../../core/netutil.js';
import { cleanLook } from './look.js';

// Synchronisation réseau de Doodle Brigade (l'hôte fait autorité).
//  - client -> hôte : { t: 'in', i: entrées }  (30 fois par seconde)
//  - hôte -> tous   : { t: 'snap', ... }       (20 fois par seconde, voir encode)
//                     { t: 'map', gone }       (caisses déjà détruites, pour un arrivant)
// Les clients affichent les autres joueurs avec DELAY ms de retard (interpolation entre deux
// instantanés) et leur propre soldat au dernier état connu, prolongé par sa vitesse.
export const DELAY = 100;
const r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100;
const F_GROUND = 1, F_FLY = 2, F_ALIVE = 4, F_HURT = 8;

// Entrées reçues d'un client : on ne fait confiance à rien (valeurs bornées, types forcés).
export function cleanInput(i) {
  if (!i || typeof i !== 'object') return {};
  const aim = Number(i.aim);
  return {
    mx: Math.max(-1, Math.min(1, Number(i.mx) || 0)),
    aim: Number.isFinite(aim) ? aim : undefined,
    fly: !!i.fly, fire: !!i.fire, grenade: !!i.grenade, reload: !!i.reload,
    look: cleanLook(i.l),
  };
}

// Instantané compact du monde (tableaux plutôt qu'objets : ~3 fois plus léger).
export function encode(world, events, winner) {
  return {
    t: 'snap',
    p: [...world.players.values()].map((p) => [
      p.id, Math.round(p.x), Math.round(p.y), Math.round(p.vx), Math.round(p.vy), r2(p.aim), p.dir,
      (p.onGround ? F_GROUND : 0) | (p.flying ? F_FLY : 0) | (p.alive ? F_ALIVE : 0) | (p.hurt > 0 ? F_HURT : 0),
      Math.ceil(p.hp), WEAPON_KEYS.indexOf(p.weapon), p.mag, p.spare, p.grenades, r2(p.fuel),
      p.kills, p.deaths, r1(p.respawn), r1(p.reloading), p.color, p.look,
    ]),
    b: world.bullets.map((b) => [Math.round(b.x), Math.round(b.y), Math.round(b.vx), Math.round(b.vy), WEAPON_KEYS.indexOf(b.weapon)]),
    g: world.grenades.map((g) => [Math.round(g.x), Math.round(g.y), r1(g.fuse)]),
    k: world.pickups.map((k) => (k.wait > 0 ? 0 : 1)).join(''),
    e: events,
    w: winner ?? null,
  };
}

function decodePlayer(a, p = {}) {
  const [id, x, y, vx, vy, aim, dir, f, hp, wi, mag, spare, grenades, fuel, kills, deaths, respawn, reloading, color, look] = a;
  return Object.assign(p, {
    id, x, y, vx, vy, aim, dir, hp, mag, spare, grenades, fuel, kills, deaths, respawn, reloading, color, look,
    onGround: !!(f & F_GROUND), flying: !!(f & F_FLY), alive: !!(f & F_ALIVE), hurt: f & F_HURT ? 0.1 : 0,
    weapon: WEAPON_KEYS[wi] ?? 'pistol',
  });
}

// Met à jour la vue d'un client (même forme qu'un monde) à l'instant `now` (ms).
// myAim : visée locale, appliquée tout de suite à son propre soldat (réactivité).
export function updateView(view, snaps, now, myId, myAim) {
  const last = snaps[snaps.length - 1];
  if (!last) return;
  const age = Math.min((now - last.time) / 1000, 0.15);
  const seen = new Set();
  for (const a of last.p) {
    const id = a[0];
    seen.add(id);
    const p = decodePlayer(a, view.players.get(id));
    view.players.set(id, p);
    if (id === myId) {
      p.x += p.vx * Math.min(age, 0.1);
      p.y += p.vy * Math.min(age, 0.1);
      p.aim = myAim ?? p.aim;
    } else {
      const pos = interpolate(snaps, now - DELAY, (s) => {
        const q = s.p.find((e) => e[0] === id);
        return q && [q[1], q[2]];
      });
      if (pos) [p.x, p.y] = pos;
    }
  }
  for (const id of view.players.keys()) if (!seen.has(id)) view.players.delete(id);
  view.bullets = last.b.map(([x, y, vx, vy, wi]) => ({ x: x + vx * age, y: y + vy * age, vx, vy, weapon: WEAPON_KEYS[wi] }));
  view.grenades = last.g.map(([x, y, fuse]) => ({ x, y, fuse: fuse - age }));
  view.pickups.forEach((k, i) => (k.wait = last.k[i] === '1' ? 0 : 1));
}
