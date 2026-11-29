import { WEAPONS, HEALS } from './combat.js';

// Effets de Doodle Brigade : transforme les événements de la simulation (world.events) en
// particules, sons (atténués avec la distance), tremblements et petits messages.
// Purement visuel/sonore : rien ici n'influence la partie.

export const SHOT_SOUNDS = {
  pistol: [{ freq: 900, to: 300, dur: 0.07, type: 'square', vol: 0.1 }, { type: 'noise', dur: 0.05, vol: 0.12 }],
  smg: [{ type: 'noise', dur: 0.04, vol: 0.12 }, { freq: 600, to: 250, dur: 0.04, type: 'square', vol: 0.07 }],
  shotgun: [{ type: 'noise', dur: 0.22, vol: 0.3 }, { freq: 150, to: 50, dur: 0.2, type: 'square', vol: 0.2 }],
  sniper: [{ freq: 1800, to: 200, dur: 0.25, type: 'sawtooth', vol: 0.15 }, { type: 'noise', dur: 0.1, vol: 0.25 }],
  bazooka: [{ type: 'noise', dur: 0.4, vol: 0.18 }, { freq: 200, to: 500, dur: 0.4, type: 'triangle', vol: 0.12 }],
};
export const BOOM = [{ type: 'noise', dur: 0.6, vol: 0.4 }, { freq: 90, to: 30, dur: 0.6, type: 'square', vol: 0.3 }];
const SOUNDS = {
  hit: [{ freq: 300, to: 150, dur: 0.06, type: 'triangle', vol: 0.15 }],
  impact: [{ type: 'noise', dur: 0.03, vol: 0.05 }],
  crate: [{ type: 'noise', dur: 0.25, vol: 0.2 }, { freq: 200, to: 90, dur: 0.15, type: 'square', vol: 0.1 }],
  throw: [{ type: 'noise', dur: 0.12, vol: 0.08 }, { freq: 500, to: 900, dur: 0.12, type: 'triangle', vol: 0.06 }],
  bounce: [{ freq: 700, to: 500, dur: 0.04, type: 'square', vol: 0.05 }],
  pickup: [{ freq: 600, to: 1200, dur: 0.12, type: 'square', vol: 0.12 }],
  death: [{ freq: 400, to: 80, dur: 0.4, type: 'sawtooth', vol: 0.15 }],
  spawn: [{ freq: 300, to: 900, dur: 0.2, type: 'triangle', vol: 0.1 }],
  reload: [{ freq: 220, dur: 0.05, type: 'square', vol: 0.1 }, { freq: 330, dur: 0.05, type: 'square', vol: 0.1, at: 0.12 }],
  heal: [{ freq: 500, to: 1000, dur: 0.15, type: 'triangle', vol: 0.15 }, { freq: 750, to: 1300, dur: 0.15, type: 'triangle', vol: 0.1, at: 0.1 }],
};
const HEAR = 520; // au-delà, on n'entend plus rien

// getMe() : le soldat du joueur local (peut être absent au tout début d'une partie en ligne).
export function effects(core, world, getMe) {
  const fx = { particles: [], shake: 0, toast: null };
  const dist = (e) => {
    const me = getMe();
    return me ? Math.hypot(e.x - me.x, e.y - me.y) : 0;
  };
  // Son atténué selon la distance au joueur
  const play = (notes, e) => {
    const k = e ? Math.max(0, 1 - dist(e) / HEAR) : 1;
    if (k > 0.05) core.sfx(notes.map((n) => ({ ...n, vol: (n.vol ?? 0.15) * k })));
  };
  const burst = (x, y, n, { color, speed = 120, size = 2, life = 0.4, g = 1, grow = false }) => {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = speed * (0.4 + Math.random() * 0.6);
      fx.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, size, life, max: life, color, g, grow });
    }
  };
  const toast = (text) => (fx.toast = { text, t: 1.6 });

  fx.consume = (names) => {
    const me = getMe() ?? {};
    for (const e of world.events) {
      switch (e.type) {
        case 'shot':
          play(SHOT_SOUNDS[e.weapon], e);
          burst(e.x, e.y, 3, { color: '#ffd23f', speed: 60, size: 2, life: 0.08, g: 0 });
          break;
        case 'impact':
          play(SOUNDS.impact, e);
          burst(e.x, e.y, 3, { color: '#8d8d99', speed: 90, size: 1.5, life: 0.25 });
          break;
        case 'hit':
          play(SOUNDS.hit, e);
          burst(e.x, e.y, 5, { color: '#e63946', speed: 110, size: 2, life: 0.35 }); // taches d'encre rouge
          break;
        case 'boom':
          play(BOOM, e);
          burst(e.x, e.y, 14, { color: '#ff9f1c', speed: 160, size: 4, life: 0.35, g: 0, grow: true });
          burst(e.x, e.y, 8, { color: '#9ca3af', speed: 60, size: 5, life: 0.8, g: -0.2, grow: true });
          fx.shake = Math.max(fx.shake, 12 * Math.max(0, 1 - dist(e) / 400));
          if (dist(e) < 150) core.buzz(80);
          break;
        case 'crate':
          play(SOUNDS.crate, e);
          burst(e.x, e.y, 8, { color: '#9c6b2f', speed: 150, size: 2.5, life: 0.6 });
          break;
        case 'throw':
          play(SOUNDS.throw, e);
          break;
        case 'bounce':
          play(SOUNDS.bounce, e);
          break;
        case 'pickup':
          if (e.id === me.id) {
            play(HEALS[e.item] ? SOUNDS.heal : SOUNDS.pickup);
            toast(HEALS[e.item] ? `Soin +${HEALS[e.item].hp}` : `${WEAPONS[e.item].name} !`);
          }
          break;
        case 'reload':
          if (e.id === me.id) play(SOUNDS.reload);
          break;
        case 'death':
          play(SOUNDS.death, e);
          burst(e.x, e.y, 16, { color: '#1d1d27', speed: 170, size: 2.5, life: 0.6 });
          if (e.id === me.id) (core.buzz(150), (fx.shake = 8), toast(`Éliminé par ${names(e.by) ?? '…'}`));
          else if (e.by === me.id) toast(`${names(e.id)} éliminé !`);
          break;
        case 'spawn':
          play(SOUNDS.spawn, e);
          burst(e.x, e.y - 15, 10, { color: '#4cc9f0', speed: 80, size: 2, life: 0.4, g: 0 });
          break;
      }
    }
    world.events.length = 0;
  };

  fx.update = (dt) => {
    for (const q of fx.particles) {
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      q.vy += 500 * q.g * dt;
      q.life -= dt;
    }
    fx.particles = fx.particles.filter((q) => q.life > 0);
    fx.shake = Math.max(0, fx.shake - dt * 30);
    if (fx.toast && (fx.toast.t -= dt) <= 0) fx.toast = null;
  };
  return fx;
}
