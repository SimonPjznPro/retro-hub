import { TILE } from './map.js';

// Déplacement d'un soldat : course, bottes à réaction, gravité, collisions avec les tuiles.
// Position = milieu des pieds (x, y).
export const P = {
  w: 14, h: 30, // boîte de collision
  run: 150,
  // Inertie : on accélère franchement quand on pousse le stick, on glisse quand on le lâche.
  groundAccel: 900, airAccel: 450, groundFriction: 500, airFriction: 120,
  gravity: 800, maxFall: 500,
  thrust: 1300, maxRise: 200, // bottes : un peu plus fortes que la gravité
  fuelUse: 0.38, fuelRegenGround: 0.7, fuelRegenAir: 0.12, // en "réservoirs" par seconde
};

// La boîte d'un soldat en (x, y) chevauche-t-elle une tuile pleine ?
export function hitsWall(map, x, y) {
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

export function stepBody(map, p, input, dt) {
  const { mx = 0, fly = false } = input;

  // Course : on accélère vers la vitesse visée ; sans commande, on glisse sur son élan.
  const target = Math.max(-1, Math.min(1, mx)) * P.run;
  const pushing = Math.abs(mx) > 0.1;
  const accel = (p.onGround ? (pushing ? P.groundAccel : P.groundFriction) : pushing ? P.airAccel : P.airFriction) * dt;
  p.vx += Math.max(-accel, Math.min(accel, target - p.vx));
  if (pushing) p.dir = Math.sign(mx); // le corps regarde où il va

  // Bottes à réaction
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
