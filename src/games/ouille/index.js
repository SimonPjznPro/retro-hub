import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import { N, WAVES, ORDER, levelLabel, active, covers, done, makeWave } from './threats.js';
import { W, H, CELL, GX, GY, C, ready, drawBoard, drawThreat, drawHud, drawShadow } from './draw.js';
import { startDeath, updateDeath, drawDeath, DEATH_TIME } from './deaths.js';

// Mr. Ouch! : survivre sur une grille balayée par des vagues de menaces annoncées par des
// flèches. Un niveau par type de menace (6 vagues chacun), puis INFERNO. Un swipe = une case.
// Score = vagues survécues. Une seule touche = fin.

// Bruit joué quand la menace entre en jeu.
const SOUNDS = {
  rock: [{ type: 'noise', dur: 0.35, vol: 0.12 }, { freq: 70, to: 50, dur: 0.35, type: 'triangle', vol: 0.3 }],
  cannon: [{ type: 'noise', dur: 0.2, vol: 0.3 }, { freq: 120, to: 40, dur: 0.2, type: 'square', vol: 0.2 }],
  laser: [{ freq: 1400, to: 200, dur: 0.35, type: 'sawtooth', vol: 0.12 }],
  missile: [{ type: 'noise', dur: 0.5, vol: 0.15 }, { freq: 300, to: 900, dur: 0.5, type: 'triangle', vol: 0.1 }],
  pillar: [{ freq: 90, to: 60, dur: 0.3, type: 'square', vol: 0.25 }, { type: 'noise', dur: 0.1, vol: 0.2 }],
  gunner: [{ type: 'noise', dur: 0.08, vol: 0.35 }, { freq: 900, to: 300, dur: 0.08, vol: 0.15 }],
};
// Bruit de la mort, selon ce qui a tué.
const DEATH_SOUNDS = {
  rock: [{ type: 'noise', dur: 0.25, vol: 0.35 }, { freq: 120, to: 40, dur: 0.25, type: 'square', vol: 0.25 }],
  cannon: [{ type: 'noise', dur: 0.15, vol: 0.4 }, { freq: 500, to: 80, dur: 0.3, type: 'sawtooth', vol: 0.15 }],
  laser: [{ type: 'noise', dur: 0.9, vol: 0.18 }, { freq: 2000, to: 900, dur: 0.5, type: 'sawtooth', vol: 0.06 }],
  missile: [{ type: 'noise', dur: 0.8, vol: 0.5 }, { freq: 90, to: 25, dur: 0.8, type: 'square', vol: 0.35 }],
  pillar: [{ type: 'noise', dur: 0.12, vol: 0.4 }, { freq: 70, to: 35, dur: 0.3, type: 'square', vol: 0.35 }],
  gunner: [{ type: 'noise', dur: 0.06, vol: 0.4 }, { freq: 300, to: 120, dur: 0.15, type: 'triangle', vol: 0.2 }],
};
const DIRS = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const T_BANNER = 1.3, T_GAP = 0.45;

export default {
  id: 'ouille',
  title: 'Mr. Ouch!',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: C.bg,
  ready,

  thumb(ctx, w) {
    const k = w / (N * CELL + 40);
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(20 - GX, 20 - GY);
    drawBoard(ctx);
    drawThreat(ctx, { kind: 'rock', axis: 'row', index: 2, dir: 1, mul: 1, warn: 0, t: 0.7 }, 0);
    drawThreat(ctx, { kind: 'laser', axis: 'col', index: 4, dir: 1, mul: 1, warn: 0, t: 0.05 }, 0);
    drawShadow(ctx, GX + 1.5 * CELL, GY + 4.5 * CELL + 14, 12, 5);
    drawStickman(ctx, { x: GX + 1.5 * CELL, y: GY + 4.5 * CELL + 16, h: 34, pose: 'panic', t: 0.2, color: C.ink, sweat: true });
    ctx.restore();
  },

  create(core) {
    const { ctx } = core;
    const player = { c: 2, r: 3 };
    let px = player.c, py = player.r; // position affichée (glisse vers la case)
    let threats = [], score = 0, level = 0, wave = 0, t = 0;
    let phase = 'banner', pt = 0; // banner -> wave -> gap -> wave ... -> banner (niveau suivant)
    let death = null; // animation de mort en cours (deaths.js)
    let squash = 1, flip = false, shake = 0, pop = { text: levelLabel(0), color: C.yellow, t0: 0 };

    const setPhase = (p) => {
      phase = p;
      pt = 0;
    };

    for (const [name, [dc, dr]] of Object.entries(DIRS)) {
      core.on(name, () => {
        if (phase === 'dead' || phase === 'over') return;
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
      if (phase === 'over') return;
      t += dt;
      pt += dt;
      px += (player.c - px) * Math.min(1, dt * 30);
      py += (player.r - py) * Math.min(1, dt * 30);
      squash += (1 - squash) * Math.min(1, dt * 12);
      shake = Math.max(0, shake - dt * 30);

      for (const th of threats) {
        const waiting = active(th) < 0;
        th.t += dt;
        if (waiting && active(th) >= 0) {
          core.sfx(SOUNDS[th.kind]);
          if (th.kind === 'laser' || th.kind === 'pillar') shake = Math.max(shake, 4);
        }
        if (phase === 'wave' && onLine(th) && covers(th, along(th), threats)) {
          setPhase('dead');
          death = startDeath(th, GX + (px + 0.5) * CELL, GY + (py + 0.5) * CELL + 17, flip);
          th.spent = th.kind === 'missile' || th.kind === 'gunner'; // le missile explose, la balle reste dans le corps
          shake = th.kind === 'missile' ? 22 : 14;
          pop = { text: 'OUILLE !', color: C.red, t0: t };
          core.sfx(DEATH_SOUNDS[th.kind]);
          core.buzz(th.kind === 'missile' ? 350 : 200);
        }
      }
      threats = threats.filter((th) => !done(th) && !(th.spent && th.kind === 'missile'));
      if (death) updateDeath(death, dt);

      if (phase === 'dead') {
        if (pt > DEATH_TIME[death.kind]) {
          setPhase('over');
          core.sfx('lose');
          core.gameOver(score);
        }
      } else if (phase === 'banner' && pt > T_BANNER) {
        threats = makeWave(level, wave, player);
        setPhase('wave');
      } else if (phase === 'wave' && threats.length === 0) {
        // Vague survécue
        score++;
        wave++;
        core.sfx([{ freq: 900, dur: 0.05, vol: 0.1 }, { freq: 1300, dur: 0.08, vol: 0.1, at: 0.05 }]);
        if (wave === WAVES) {
          level++;
          wave = 0;
          pop = { text: level < ORDER.length ? levelLabel(level) : 'INFERNO !', color: C.yellow, t0: t };
          core.sfx('win');
          setPhase('banner');
        } else setPhase('gap');
      } else if (phase === 'gap' && pt > T_GAP) {
        threats = makeWave(level, wave, player);
        setPhase('wave');
      }
    }

    function render() {
      ctx.save();
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawBoard(ctx);
      // Les menaces actives passent devant le stickman, les alertes derrière.
      for (const th of threats) if (active(th) < 0) drawThreat(ctx, th, t, threats);
      const dead = phase === 'dead' || phase === 'over';
      const danger = !dead && threats.some((th) => onLine(th) && active(th) < 0);
      if (death) {
        drawDeath(ctx, death, 'floor', threats);
        drawDeath(ctx, death, 'body', threats);
      } else {
        drawShadow(ctx, GX + (px + 0.5) * CELL, GY + (py + 0.5) * CELL + 15, 12, 5);
        drawStickman(ctx, {
          x: GX + (px + 0.5) * CELL, y: GY + (py + 0.5) * CELL + 17, h: 34, t, flip,
          pose: danger ? 'panic' : 'idle', squash, sweat: danger, color: C.ink,
        });
      }
      for (const th of threats) if (active(th) >= 0) drawThreat(ctx, th, t, threats);
      if (death) drawDeath(ctx, death, 'top', threats);
      ctx.restore();
      drawHud(ctx, score, levelLabel(level), Math.min(level, ORDER.length), wave);
      if (pop) drawPop(ctx, pop, t, W / 2, 70, 44);
    }

    return {
      start: () => core.loop.start(update, render),
      get player() { return player; }, // lus par les tests
      get threats() { return threats; },
    };
  },
};
