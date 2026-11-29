import { TILE } from './map.js';
import { P, hitsWall } from './physics.js';
import { WEAPONS, shoulder } from './combat.js';

// Bots : produisent les mêmes entrées qu'un joueur humain ({ mx, fly, aim, fire, grenade }).
// Volontairement imparfaits : temps de réaction, visée qui tremble, pas de grenade.

// Ligne de vue entre deux points (aucune tuile pleine sur le trajet).
export function lineOfSight(map, a, b) {
  const d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.ceil(d / 8);
  for (let k = 1; k < n; k++) {
    const x = a.x + ((b.x - a.x) * k) / n, y = a.y + ((b.y - a.y) * k) / n;
    if (map.isSolid(Math.floor(x / TILE), Math.floor(y / TILE))) return false;
  }
  return true;
}

export const newBrain = () => ({ err: 0, react: 0.6, strafe: 1, strafeT: 0, hover: 0 });
const MAX_ERR = 0.28, REACT = 0.6; // imprécision (rad) et temps de réaction (s) : à régler pour la difficulté

export function botInput(world, bot, brain, dt) {
  const rand = world.rand;
  if (!bot.alive) return {};
  const enemies = [...world.players.values()].filter((q) => q.alive && q !== bot);
  const target = enemies.sort((a, b) => Math.hypot(a.x - bot.x, a.y - bot.y) - Math.hypot(b.x - bot.x, b.y - bot.y))[0];

  // Change de direction de temps en temps (esquive)
  if ((brain.strafeT -= dt) <= 0) {
    brain.strafe = rand() < 0.5 ? -1 : 1;
    brain.strafeT = 0.8 + rand() * 1.5;
  }
  if (!target) return { mx: brain.strafe * 0.5 };

  const dx = target.x - bot.x, dist = Math.hypot(dx, target.y - bot.y);
  let mx = dist > 260 ? Math.sign(dx) : dist < 110 ? -Math.sign(dx) : brain.strafe * 0.7;
  // Un mur devant ? On vole par-dessus.
  const blocked = hitsWall(world.map, bot.x + Math.sign(mx) * 10, bot.y - 2);
  brain.hover = Math.max(0, brain.hover - dt);
  if (target.y < bot.y - 60 && bot.fuel > 0.3 && rand() < 0.05) brain.hover = 0.6;
  const fly = (blocked && bot.fuel > 0.1) || (brain.hover > 0 && bot.fuel > 0.05);

  // Visée : vers la poitrine de la cible, avec une erreur qui dérive
  const from = shoulder(bot), to = { x: target.x, y: target.y - P.h * 0.6 };
  brain.err = Math.max(-MAX_ERR, Math.min(MAX_ERR, brain.err + (rand() - 0.5) * 0.1));
  const aim = Math.atan2(to.y - from.y, to.x - from.x) + brain.err;

  // Tire après un temps de réaction, seulement s'il voit sa cible à portée
  const w = WEAPONS[bot.weapon];
  const visible = dist < w.speed * w.life && lineOfSight(world.map, from, to);
  brain.react = visible ? brain.react - dt : REACT;
  return { mx, fly, aim, fire: visible && brain.react <= 0 };
}
