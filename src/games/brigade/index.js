import { createSticks, drawStick, STICK_R } from '../../core/joystick.js';
import { buildMap } from './map.js';
import { createWorld, addPlayer, step, P } from './sim.js';
import { W, H, ZOOM, VW, VH, C, drawWorld, drawSoldier, drawAimLine, drawFuel } from './draw.js';

// Doodle Brigade : shooter 2D avec jetpack. Étape 7a : physique, jetpack et commandes, en solo.
// Commandes : stick gauche = bouger (vers le haut = jetpack), stick droit = viser.
// Au clavier : flèches / ZQSD / WASD, Espace = jetpack, souris = viser.
const ME = 'moi';
const DEAD_ZONE = 0.18;
const KEYS = {
  left: ['ArrowLeft', 'KeyA', 'KeyQ'], right: ['ArrowRight', 'KeyD'],
  fly: ['ArrowUp', 'KeyW', 'KeyZ', 'Space'],
};

export default {
  id: 'brigade',
  title: 'Doodle Brigade',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: C.paper,

  thumb(ctx, w) {
    const map = buildMap();
    const p = { x: 330, y: 600, aim: -0.4, vx: 0, onGround: false, flying: true };
    const k = w / 260;
    ctx.save();
    ctx.scale(k, k);
    drawWorld(ctx, map, { x: 200, y: 470 });
    drawSoldier(ctx, p, { x: 200, y: 470 }, 0.1);
    ctx.restore();
  },

  create(core) {
    const { ctx, signal } = core;
    const world = createWorld(buildMap());
    const me = addPlayer(world, ME, 0);
    const stage = core.canvas.parentElement;
    const sticks = createSticks(stage, signal, core.toLocal, W);
    const cam = { x: 0, y: 0 };
    const keys = new Set();
    let mouse = null, t = 0, hissT = 0, wasGround = true, lastVy = 0;

    // Clavier (PC) : on mémorise les touches enfoncées.
    addEventListener('keydown', (e) => {
      if (Object.values(KEYS).flat().includes(e.code)) {
        keys.add(e.code);
        e.preventDefault();
      }
    }, { signal });
    addEventListener('keyup', (e) => keys.delete(e.code), { signal });
    // Souris (PC) : vise vers le pointeur.
    stage.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (mouse = core.toLocal(e.clientX, e.clientY)), { signal });
    const held = (action) => KEYS[action].some((k) => keys.has(k));

    function readInput() {
      const L = sticks.left, R = sticks.right;
      let mx = 0, fly = false, aim = me.aim;
      if (L.active) {
        mx = Math.abs(L.x) > DEAD_ZONE ? L.x : 0;
        fly = L.y < -0.45; // pousser le stick vers le haut = jetpack
      } else {
        mx = held('right') - held('left');
        fly = held('fly');
      }
      if (R.active && Math.hypot(R.x, R.y) > 0.25) aim = Math.atan2(R.y, R.x);
      else if (mouse) aim = Math.atan2(mouse.y / ZOOM - (me.y - cam.y - P.h * 0.7), mouse.x / ZOOM - (me.x - cam.x));
      else if (mx) aim = mx > 0 ? 0 : Math.PI; // sans visée : regarde où il va
      return { mx, fly, aim };
    }

    function update(dt) {
      t += dt;
      step(world, new Map([[ME, readInput()]]), dt);

      // Sons : souffle du jetpack, choc à l'atterrissage
      if (me.flying && (hissT -= dt) <= 0) {
        core.sfx([{ type: 'noise', dur: 0.09, vol: 0.05 }]);
        hissT = 0.08;
      }
      if (me.onGround && !wasGround && lastVy > 350) {
        core.sfx([{ freq: 120, to: 60, dur: 0.12, type: 'triangle', vol: 0.25 }]);
        core.buzz(20);
      }
      wasGround = me.onGround;
      lastVy = me.vy || lastVy * 0.9;

      // Caméra : suit le joueur en douceur, un peu en avance dans la direction de visée
      const tx = me.x + Math.cos(me.aim) * 50 - VW / 2, ty = me.y - P.h - VH / 2 + Math.sin(me.aim) * 25;
      cam.x += (Math.max(0, Math.min(world.map.w - VW, tx)) - cam.x) * Math.min(1, dt * 6);
      cam.y += (Math.max(0, Math.min(world.map.h - VH, ty)) - cam.y) * Math.min(1, dt * 6);
    }

    function render() {
      ctx.save();
      ctx.scale(ZOOM, ZOOM);
      drawWorld(ctx, world.map, cam);
      if (sticks.right.active) drawAimLine(ctx, me, cam);
      drawSoldier(ctx, me, cam, t);
      ctx.restore();
      drawFuel(ctx, me.fuel);
      drawStick(ctx, sticks.left, STICK_R + 30, H - STICK_R - 24, 'Bouger · haut = jetpack');
      drawStick(ctx, sticks.right, W - STICK_R - 30, H - STICK_R - 24, 'Viser');
    }

    // Recentre la caméra d'emblée (pas de travelling au lancement)
    cam.x = Math.max(0, Math.min(world.map.w - VW, me.x - VW / 2));
    cam.y = Math.max(0, Math.min(world.map.h - VH, me.y - VH / 2));

    return {
      start: () => core.loop.start(update, render),
      get me() { return me; }, // lu par les tests
    };
  },
};
