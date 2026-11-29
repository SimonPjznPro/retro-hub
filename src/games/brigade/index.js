import { createSticks, drawStick, STICK_R } from '../../core/joystick.js';
import { drawPop } from '../../core/pop.js';
import { buildMap } from './map.js';
import { createWorld, addPlayer, step, P } from './sim.js';
import { shoulder } from './combat.js';
import { botInput, newBrain } from './bots.js';
import {
  W, H, ZOOM, VW, VH, C, TEAM, drawWorld, drawSoldier, drawProjectiles, drawPickups,
  drawParticles, drawAimLine, drawHud, drawGrenadeButton,
} from './draw.js';
import { effects } from './fx.js';

// Doodle Brigade : shooter 2D avec bottes à réaction. Mode Entraînement contre 3 bots,
// le premier à KILLS_TO_WIN éliminations gagne.
// Commandes : stick gauche = bouger (vers le haut = bottes), stick droit = viser ;
// pousser le stick droit au-delà de l'anneau rouge = tirer. Bouton grenade au-dessus.
// Au clavier : flèches / ZQSD / WASD, Espace = bottes, souris = viser, clic = tirer, G = grenade.
const ME = 'moi';
const BOTS = [['crayon', 'Crayon'], ['gomme', 'Gomme'], ['regle', 'Règle']];
const KILLS_TO_WIN = 10;
const DEAD_ZONE = 0.18, AIM_AT = 0.25, FIRE_AT = 0.8; // seuils du stick droit
const GBTN = { x: W - 40, y: H - 165, r: 22 }; // bouton grenade
const KEYS = {
  left: ['ArrowLeft', 'KeyA', 'KeyQ'], right: ['ArrowRight', 'KeyD'],
  fly: ['ArrowUp', 'KeyW', 'KeyZ', 'Space'], grenade: ['KeyG'],
};

export default {
  id: 'brigade',
  title: 'Doodle Brigade',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: C.paper,

  thumb(ctx, w) {
    const world = createWorld(buildMap());
    const p = addPlayer(world, 'a');
    Object.assign(p, { x: 330, y: 600, aim: -0.4, dir: 1, flying: true, weapon: 'bazooka' });
    const k = w / 230;
    ctx.save();
    ctx.scale(k, k);
    drawWorld(ctx, world.map, { x: 220, y: 480 });
    drawSoldier(ctx, p, { x: 220, y: 480 }, 0.1);
    ctx.restore();
  },

  create(core) {
    const { ctx, signal } = core;
    const world = createWorld(buildMap());
    const me = addPlayer(world, ME, 0);
    const names = new Map([[ME, 'Toi']]);
    const colors = new Map([[ME, TEAM[0]]]);
    const brains = new Map();
    BOTS.forEach(([id, name], i) => {
      addPlayer(world, id, i + 1);
      names.set(id, name);
      colors.set(id, TEAM[i + 1]);
      brains.set(id, newBrain());
    });

    const stage = core.canvas.parentElement;
    const inButton = (p) => Math.hypot(p.x - GBTN.x, p.y - GBTN.y) < GBTN.r + 8;
    const sticks = createSticks(stage, signal, core.toLocal, W, inButton);
    const cam = { x: 0, y: 0 };
    const keys = new Set();
    const fx = effects(core, world, me, cam);
    let mouse = null, mouseFire = false, gPointer = null, t = 0, phase = 'play', endT = 0, pop = null;

    // ----- Commandes PC et bouton grenade -----
    addEventListener('keydown', (e) => {
      if (Object.values(KEYS).flat().includes(e.code)) (keys.add(e.code), e.preventDefault());
    }, { signal });
    addEventListener('keyup', (e) => keys.delete(e.code), { signal });
    stage.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    stage.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (mouse = core.toLocal(e.clientX, e.clientY)), { signal });
    stage.addEventListener('pointerdown', (e) => {
      const p = core.toLocal(e.clientX, e.clientY);
      if (inButton(p)) gPointer = e.pointerId;
      else if (e.pointerType === 'mouse') e.button === 2 ? (gPointer = e.pointerId) : (mouseFire = true);
    }, { signal });
    const up = (e) => {
      if (e.pointerId === gPointer) gPointer = null;
      if (e.pointerType === 'mouse') mouseFire = false;
    };
    stage.addEventListener('pointerup', up, { signal });
    stage.addEventListener('pointercancel', up, { signal });
    const held = (action) => KEYS[action].some((k) => keys.has(k));

    function readInput() {
      const L = sticks.left, R = sticks.right, r = Math.hypot(R.x, R.y);
      let mx, fly, aim = me.aim;
      if (L.active) {
        mx = Math.abs(L.x) > DEAD_ZONE ? L.x : 0;
        fly = L.y < -0.45; // pousser le stick vers le haut = bottes
      } else {
        mx = held('right') - held('left');
        fly = held('fly');
      }
      if (R.active && r > AIM_AT) aim = Math.atan2(R.y, R.x);
      else if (mouse) {
        const s = shoulder(me);
        aim = Math.atan2(mouse.y / ZOOM - (s.y - cam.y), mouse.x / ZOOM - (s.x - cam.x));
      } else if (mx) aim = mx > 0 ? 0 : Math.PI;
      const fire = (R.active && r >= FIRE_AT) || mouseFire;
      return { mx, fly, aim, fire, grenade: gPointer !== null || held('grenade') };
    }

    function scores() {
      return [...world.players.values()]
        .sort((a, b) => b.kills - a.kills)
        .map((p) => [names.get(p.id), p.kills, colors.get(p.id)]);
    }

    function update(dt) {
      t += dt;
      if (phase === 'end') {
        if ((endT -= dt) <= 0) {
          phase = 'over';
          core.gameOver(me.kills);
        }
        fx.update(dt);
        return;
      }
      if (phase === 'over') return;
      const inputs = new Map([[ME, readInput()]]);
      for (const [id, brain] of brains) inputs.set(id, botInput(world, world.players.get(id), brain, dt));
      step(world, inputs, dt);
      fx.consume(names);
      fx.update(dt);

      const winner = [...world.players.values()].find((p) => p.kills >= KILLS_TO_WIN);
      if (winner) {
        phase = 'end';
        endT = 2.2;
        pop = { text: winner === me ? 'VICTOIRE !' : `${names.get(winner.id)} gagne`, color: winner === me ? C.flame2 : C.red, t0: t };
        core.sfx(winner === me ? 'win' : 'lose');
      }

      // Caméra : suit le joueur en douceur, un peu en avance dans la direction de visée
      const tx = me.x + Math.cos(me.aim) * 50 - VW / 2, ty = me.y - P.h - VH / 2 + Math.sin(me.aim) * 25;
      cam.x += (Math.max(0, Math.min(world.map.w - VW, tx)) - cam.x) * Math.min(1, dt * 6);
      cam.y += (Math.max(0, Math.min(world.map.h - VH, ty)) - cam.y) * Math.min(1, dt * 6);
    }

    function render() {
      ctx.save();
      const s = fx.shake;
      if (s) ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      ctx.scale(ZOOM, ZOOM);
      drawWorld(ctx, world.map, cam);
      drawPickups(ctx, world, cam, t);
      const R = sticks.right, aiming = R.active && Math.hypot(R.x, R.y) > AIM_AT;
      if (aiming && me.alive) drawAimLine(ctx, me, cam, Math.hypot(R.x, R.y) >= FIRE_AT);
      for (const p of world.players.values()) {
        drawSoldier(ctx, p, cam, t, colors.get(p.id), p === me ? null : names.get(p.id));
      }
      drawProjectiles(ctx, world, cam);
      drawParticles(ctx, fx.particles, cam);
      ctx.restore();

      drawHud(ctx, me, scores(), KILLS_TO_WIN);
      if (fx.toast) {
        ctx.fillStyle = C.ink;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(fx.toast.text, W / 2, 40);
      }
      if (!me.alive && phase === 'play') {
        ctx.fillStyle = C.red;
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`Réapparition dans ${Math.ceil(me.respawn)}…`, W / 2, H / 2);
      }
      drawStick(ctx, sticks.left, STICK_R + 30, H - STICK_R - 24, 'Bouger · haut = bottes');
      drawStick(ctx, sticks.right, W - STICK_R - 30, H - STICK_R - 24, 'Viser · loin = tirer', FIRE_AT);
      drawGrenadeButton(ctx, GBTN.x, GBTN.y, GBTN.r, me.grenades, gPointer !== null);
      if (pop) drawPop(ctx, pop, t, W / 2, H / 2 - 30, 48);
    }

    // Caméra placée d'emblée sur le joueur (pas de travelling au lancement)
    cam.x = Math.max(0, Math.min(world.map.w - VW, me.x - VW / 2));
    cam.y = Math.max(0, Math.min(world.map.h - VH, me.y - VH / 2));

    return {
      start: () => core.loop.start(update, render),
      get me() { return me; }, // lu par les tests
    };
  },
};

