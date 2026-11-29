import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import { N, KINDS, unlocked, nextUnlock, active, covers, done, spawn, spawnDelay, maxThreats } from './threats.js';
import { W, H, CELL, GX, GY, C, drawBoard, drawThreat, drawHud } from './draw.js';

// M. Ouille!! : survivre sur une grille balayée par des menaces annoncées par des flèches.
// Un swipe = une case. Chaque menace esquivée = 1 point. Une seule touche = fin.

// Bruit joué quand la menace entre en jeu.
const SOUNDS = {
  rock: [{ type: 'noise', dur: 0.35, vol: 0.12 }, { freq: 70, to: 50, dur: 0.35, type: 'triangle', vol: 0.3 }],
  cannon: [{ type: 'noise', dur: 0.2, vol: 0.3 }, { freq: 120, to: 40, dur: 0.2, type: 'square', vol: 0.2 }],
  laser: [{ freq: 1400, to: 200, dur: 0.35, type: 'sawtooth', vol: 0.12 }],
  missile: [{ type: 'noise', dur: 0.5, vol: 0.15 }, { freq: 300, to: 900, dur: 0.5, type: 'triangle', vol: 0.1 }],
  pillar: [{ freq: 90, to: 60, dur: 0.3, type: 'square', vol: 0.25 }, { type: 'noise', dur: 0.1, vol: 0.2 }],
  gunner: [{ type: 'noise', dur: 0.08, vol: 0.35 }, { freq: 900, to: 300, dur: 0.08, vol: 0.15 }],
};
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };

export default {
  id: 'ouille',
  title: 'M. Ouille!!',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: C.bg,

  thumb(ctx, w) {
    const k = w / (N * CELL + 40);
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(20 - GX, 20 - GY);
    drawBoard(ctx);
    drawThreat(ctx, { kind: 'rock', axis: 'row', index: 2, dir: 1, t: KINDS.rock.warn + 0.7 }, 0);
    drawThreat(ctx, { kind: 'laser', axis: 'col', index: 4, dir: 1, t: KINDS.laser.warn + 0.05 }, 0);
    drawStickman(ctx, { x: GX + 1.5 * CELL, y: GY + 4.5 * CELL + 16, h: 34, pose: 'panic', t: 0.2, color: C.ink, ink: C.fg, sweat: true });
    ctx.restore();
  },

  create(core) {
    const { ctx } = core;
    const player = { c: 2, r: 3 };
    let px = player.c, py = player.r; // position affichée (glisse vers la case)
    let threats = [], score = 0, t = 0, nextSpawn = 1, dead = -1;
    let squash = 1, flip = false, shake = 0, pop = null, known = unlocked(0).length;

    for (const [name, [dc, dr]] of Object.entries(DIRS)) {
      core.on(name, () => {
        if (dead >= 0) return;
        const c = player.c + dc, r = player.r + dr;
        if (c < 0 || c >= N || r < 0 || r >= N) {
          squash = 0.8;
          core.sfx('blip');
          return;
        }
        player.c = c;
        player.r = r;
        if (dc) flip = dc < 0;
        squash = 1.2;
        core.sfx('move');
      });
    }

    const onLine = (th) => (th.axis === 'row' ? player.r === th.index : player.c === th.index);
    const along = (th) => (th.axis === 'row' ? player.c : player.r);

    function update(dt) {
      t += dt;
      px += (player.c - px) * Math.min(1, dt * 30);
      py += (player.r - py) * Math.min(1, dt * 30);
      squash += (1 - squash) * Math.min(1, dt * 12);
      shake = Math.max(0, shake - dt * 30);

      for (const th of threats) {
        const wasWaiting = active(th) < 0;
        th.t += dt;
        if (wasWaiting && active(th) >= 0) {
          core.sfx(SOUNDS[th.kind]);
          if (th.kind === 'laser' || th.kind === 'pillar') shake = Math.max(shake, 4);
        }
        if (dead < 0 && onLine(th) && covers(th, along(th))) {
          dead = 0;
          shake = 14;
          pop = { text: 'OUILLE !', color: C.red, t0: t };
          core.sfx('hit');
          core.buzz(200);
        }
      }

      // Menaces terminées : un point chacune si on est encore en vie.
      const before = threats.length;
      threats = threats.filter((th) => !done(th));
      if (dead < 0 && threats.length < before) {
        score += before - threats.length;
        core.sfx([{ freq: 1200, dur: 0.03, vol: 0.06 }]);
        const now = unlocked(score).length;
        if (now > known) {
          known = now;
          pop = { text: Object.values(KINDS)[now - 1].label + ' !', color: C.yellow, t0: t };
          core.sfx('win');
        }
      }

      if (dead >= 0) {
        dead += dt;
        if (dead > 1) {
          dead = -Infinity; // une seule fois
          core.sfx('lose');
          core.gameOver(score);
        }
        return;
      }
      nextSpawn -= dt;
      if (nextSpawn <= 0 && threats.length < maxThreats(score)) {
        threats.push(spawn(score, player));
        nextSpawn = spawnDelay(score);
      }
    }

    function render() {
      ctx.save();
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawBoard(ctx);
      // Les menaces actives passent devant le stickman, les alertes derrière.
      for (const th of threats) if (active(th) < 0) drawThreat(ctx, th, t);
      const danger = threats.some((th) => onLine(th) && active(th) < 0);
      drawStickman(ctx, {
        x: GX + (px + 0.5) * CELL, y: GY + (py + 0.5) * CELL + 17, h: 34, t, flip,
        pose: dead >= 0 || dead === -Infinity ? 'dead' : danger ? 'panic' : 'idle',
        squash: dead >= 0 ? 0.7 : squash, sweat: danger, color: C.ink, ink: C.fg,
      });
      for (const th of threats) if (active(th) >= 0) drawThreat(ctx, th, t);
      ctx.restore();
      drawHud(ctx, score, nextUnlock(score));
      if (pop) drawPop(ctx, pop, t, W / 2, 70, 44);
    }

    return {
      start: () => core.loop.start(update, render),
      get player() { return player; }, // lus par les tests
      get threats() { return threats; },
    };
  },
};
