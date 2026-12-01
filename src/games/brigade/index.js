import { drawPop } from '../../core/pop.js';
import { buildMap, EMPTY } from './map.js';
import { createWorld, addPlayer, step, P } from './sim.js';
import { botInput, newBrain } from './bots.js';
import { createControls } from './controls.js';
import { encode, updateView, cleanInput } from './netsync.js';
import {
  W, H, ZOOM, VW, VH, C, TEAM, drawWorld, drawSoldier, drawProjectiles, drawPickups,
  drawParticles, drawAimLine, drawHud,
} from './draw.js';
import { effects } from './fx.js';
import { myLook, randomLook } from './look.js';
import { openEditor } from './editor.js';

// Doodle Brigade : shooter 2D avec bottes à réaction. Deux entrées dans le hub :
//  - Entraînement (solo) contre 3 bots ;
//  - Multi (2 à 6 joueurs) : l'hôte fait tourner la simulation, les clients envoient leurs
//    commandes et affichent les instantanés reçus (voir netsync.js).
// Le premier à KILLS_TO_WIN éliminations gagne la manche.
const KILLS_TO_WIN = 10;
const BOTS = [['crayon', 'Crayon'], ['gomme', 'Gomme'], ['regle', 'Règle']];
const SEND_EVERY = 1 / 20, INPUT_EVERY = 1 / 30;

// Partie commune hôte / solo / client : caméra, commandes, effets, dessin, fin de manche.
function createScene(core, world, getMe, nameOf) {
  const { ctx } = core;
  const cam = { x: 0, y: 0 };
  const controls = createControls(core);
  const fx = effects(core, world, getMe);
  let t = 0, phase = 'play', endT = 0, pop = null;

  const scene = {
    cam, controls, fx,
    get phase() {
      return phase;
    },
    // À appeler à chaque image, après la mise à jour du monde.
    update(dt, winnerId) {
      t += dt;
      fx.consume(nameOf);
      fx.update(dt);
      const me = getMe();
      if (phase === 'play' && winnerId != null) {
        phase = 'end';
        endT = 2.2;
        const won = winnerId === me?.id;
        pop = { text: won ? 'VICTOIRE !' : `${nameOf(winnerId)} gagne`, color: won ? C.flame2 : C.red, t0: t };
        core.sfx(won ? 'win' : 'lose');
      } else if (phase === 'end' && (endT -= dt) <= 0) {
        phase = 'over';
        core.gameOver(me?.kills ?? 0);
      }
      if (!me) return;
      // Caméra : suit le joueur en douceur, un peu en avance dans la direction de visée
      const tx = me.x + Math.cos(me.aim) * 50 - VW / 2, ty = me.y - P.h - VH / 2 + Math.sin(me.aim) * 25;
      const k = cam.placed ? Math.min(1, dt * 6) : 1; // première image : directement sur le joueur
      cam.x += (Math.max(0, Math.min(world.map.w - VW, tx)) - cam.x) * k;
      cam.y += (Math.max(0, Math.min(world.map.h - VH, ty)) - cam.y) * k;
      cam.placed = true;
    },
    render(waiting) {
      const me = getMe();
      ctx.save();
      const s = fx.shake;
      if (s) ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
      ctx.scale(ZOOM, ZOOM);
      drawWorld(ctx, world.map, cam);
      drawPickups(ctx, world, cam, t);
      if (me?.alive && controls.aiming) drawAimLine(ctx, me, cam, controls.firing);
      for (const p of world.players.values()) drawSoldier(ctx, p, cam, t, TEAM[p.color % TEAM.length], p === me ? null : nameOf(p.id));
      drawProjectiles(ctx, world, cam);
      drawParticles(ctx, fx.particles, cam);
      ctx.restore();

      const scores = [...world.players.values()].sort((a, b) => b.kills - a.kills)
        .map((p) => [p === me ? 'Toi' : nameOf(p.id), p.kills, TEAM[p.color % TEAM.length]]);
      if (me) drawHud(ctx, me, scores, KILLS_TO_WIN);
      ctx.textAlign = 'center';
      if (fx.toast) {
        ctx.fillStyle = C.ink;
        ctx.font = 'bold 14px system-ui, sans-serif';
        ctx.fillText(fx.toast.text, W / 2, 40);
      }
      const big = waiting ? "En attente de l'hôte…" : me && !me.alive && phase === 'play' ? `Réapparition dans ${Math.ceil(me.respawn)}…` : null;
      if (big) {
        ctx.fillStyle = C.red;
        ctx.font = '900 22px system-ui, sans-serif';
        ctx.fillText(big, W / 2, H / 2);
      }
      controls.draw(ctx, me);
      if (pop) drawPop(ctx, pop, t, W / 2, H / 2 - 30, 48);
    },
  };
  return scene;
}

const winnerOf = (world) => [...world.players.values()].find((p) => p.kills >= KILLS_TO_WIN)?.id ?? null;

// Solo ou hôte : fait tourner la simulation.
function createHost(core) {
  const { room, signal } = core;
  const world = createWorld(buildMap());
  const myId = room ? room.id : 'moi';
  const me = addPlayer(world, myId, 0);
  me.look = myLook();
  const botNames = new Map(), brains = new Map(), remote = new Map();
  const nameOf = (id) => (room ? (room.names?.get(id) ?? '…') : botNames.get(id));

  if (!room) {
    BOTS.forEach(([id, name], i) => {
      addPlayer(world, id, i + 1).look = randomLook();
      botNames.set(id, name);
      brains.set(id, newBrain());
    });
  } else {
    for (const id of room.peers()) addPlayer(world, id);
    room.on('join', (id) => {
      if (!world.players.has(id)) addPlayer(world, id);
      room.send({ t: 'map', gone: world.gone }, id);
    }, signal);
    room.on('leave', (id) => (world.players.delete(id), remote.delete(id)), signal);
    room.on('message', ({ from, data }) => data?.t === 'in' && remote.set(from, cleanInput(data.i)), signal);
  }

  const scene = createScene(core, world, () => me, nameOf);
  let pending = [], sendT = 0;

  function update(dt) {
    if (scene.phase === 'over') return;
    const inputs = new Map([[myId, scene.controls.read(me, scene.cam)], ...remote]);
    for (const [id, brain] of brains) inputs.set(id, botInput(world, world.players.get(id), brain, dt));
    step(world, inputs, dt);
    if (room) pending.push(...world.events);
    const winner = winnerOf(world);
    scene.update(dt, winner); // consomme world.events (effets locaux)
    if (room && (sendT -= dt) <= 0) {
      room.send(encode(world, pending, winner));
      pending = [];
      sendT = SEND_EVERY;
    }
  }

  return {
    start: () => core.loop.start(update, () => scene.render(false)),
    get me() { return me; }, // lu par les tests
  };
}

// Client en ligne : envoie ses commandes, affiche ce que l'hôte renvoie.
function createClient(core) {
  const { room, signal } = core;
  const view = createWorld(buildMap()); // même forme qu'un monde, rempli par les instantanés
  const snaps = [];
  let winner = null, sendT = 0;
  const look = myLook();
  const nameOf = (id) => room.names?.get(id) ?? '…';
  const getMe = () => view.players.get(room.id);

  room.on('message', ({ data }) => {
    if (data?.t === 'snap') {
      snaps.push({ ...data, time: performance.now() });
      if (snaps.length > 20) snaps.shift();
      for (const e of data.e ?? []) if (e.type === 'crate') view.map.tiles[e.k] = EMPTY;
      view.events.push(...(data.e ?? []));
      winner = data.w;
    } else if (data?.t === 'map') for (const k of data.gone ?? []) view.map.tiles[k] = EMPTY;
  }, signal);

  const scene = createScene(core, view, getMe, nameOf);

  function update(dt) {
    if (scene.phase === 'over') return;
    const input = scene.controls.read(getMe(), scene.cam);
    if ((sendT -= dt) <= 0) {
      room.send({ t: 'in', i: { ...input, l: look } });
      sendT = INPUT_EVERY;
    }
    updateView(view, snaps, performance.now(), room.id, input.aim);
    scene.update(dt, winner);
  }

  return { start: () => core.loop.start(update, () => scene.render(!getMe())) };
}

function makeGame(mode) {
  return {
    id: mode === 'multi' ? 'brigade-multi' : 'brigade',
    title: 'Doodle Brigade',
    mode,
    modeLabel: mode === 'multi' ? 'En ligne · 2 à 6 joueurs' : 'Entraînement contre 3 bots',
    orientation: 'landscape',
    size: { w: W, h: H },
    bg: C.paper,
    customize: openEditor,

    thumb(ctx, w) {
      const world = createWorld(buildMap());
      const a = addPlayer(world, 'a');
      Object.assign(a, { x: 330, y: 600, aim: -0.4, dir: 1, flying: true, weapon: 'bazooka', look: myLook() });
      const k = w / 230;
      ctx.save();
      ctx.scale(k, k);
      drawWorld(ctx, world.map, { x: 220, y: 480 });
      drawSoldier(ctx, a, { x: 220, y: 480 }, 0.1);
      if (mode === 'multi') {
        const b = addPlayer(world, 'b');
        Object.assign(b, { x: 400, y: 620, aim: Math.PI + 0.3, dir: -1, onGround: true, look: '2311' });
        drawSoldier(ctx, b, { x: 220, y: 480 }, 0.1, TEAM[1]);
      }
      ctx.restore();
    },

    create: (core) => (core.room && !core.room.isHost ? createClient(core) : createHost(core)),
  };
}

export default makeGame('solo');
export const multi = makeGame('multi');
