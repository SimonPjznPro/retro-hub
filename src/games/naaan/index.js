import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import {
  W, H, GROUND, PRESS_X, DEATH_X, age, hits, done, levelParams,
  spawnBug, spawnArc, spawnFloor, spawnRain,
} from './hazards.js';
import { C, hue, drawBackground, drawBelt, drawButton, drawSpikes, drawHazard, drawHud, drawBug } from './draw.js';

// M. Naaan!! : un tapis roulant emporte le stickman vers un mur à pics.
// Appui maintenu = il court vers le bouton ; appuyer sur le bouton remplit la jauge.
// Relâcher = il se laisse emporter, ce qui sert à esquiver. Jauge pleine = niveau suivant.

const T_INTRO = 1.2, T_CLEAR = 1.4, T_DEATH = 1.1;
const START_X = 330;
const SOUNDS = {
  bug: [{ type: 'noise', dur: 0.08, vol: 0.2 }, { freq: 300, to: 120, dur: 0.1, type: 'triangle', vol: 0.2 }],
  zap: [{ freq: 1800, to: 300, dur: 0.25, type: 'sawtooth', vol: 0.1 }, { type: 'noise', dur: 0.2, vol: 0.12 }],
};

export default {
  id: 'naaan',
  title: 'M. Naaan!!',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: '#05050a',

  thumb(ctx, w) {
    const k = w / 360;
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(-20, -100);
    drawBackground(ctx, 0);
    drawBelt(ctx, 0);
    drawButton(ctx, true, 0.3);
    drawBug(ctx, 250, 200, 0.1, 1.4);
    ctx.shadowColor = C.spark;
    ctx.shadowBlur = 14;
    drawStickman(ctx, { x: 160, y: GROUND, h: 80, pose: 'run', t: 0.15, flip: true, color: C.spark, ink: C.ink, sweat: true });
    ctx.restore();
  },

  create(core) {
    const { ctx } = core;
    let level = 0, score = 0, gauge = 0, x = START_X, t = 0, beltOffset = 0;
    let phase = 'intro', pt = 0; // intro -> play -> clear -> intro ... ; play -> dead -> over
    let hazards = [], timers = {}, pressing = false, zapT = 0, shake = 0, squash = 1;
    let pop = { text: 'NIVEAU 1', color: '#ffd23f', t0: 0 };

    const setPhase = (p) => {
      phase = p;
      pt = 0;
    };
    const resetTimers = () => {
      const p = levelParams(level);
      timers = { bug: p.bugEvery, arc: p.arcEvery, floor: p.floorEvery, rain: p.rainEvery };
    };
    resetTimers();

    function die() {
      setPhase('dead');
      shake = 14;
      pop = { text: 'NAAAN !', color: C.red, t0: t };
      core.sfx('hit');
      core.sfx(SOUNDS.zap);
      core.buzz(250);
    }

    function spawn(p, dt) {
      for (const k of Object.keys(timers)) timers[k] -= dt;
      if (timers.bug <= 0) (hazards.push(spawnBug(x, Math.random, hazards)), (timers.bug = p.bugEvery));
      if (timers.arc <= 0) (hazards.push(spawnArc(hazards)), (timers.arc = p.arcEvery));
      if (timers.floor <= 0) {
        const f = spawnFloor(x, Math.random);
        if (f) hazards.push(f);
        timers.floor = p.floorEvery;
      }
      if (timers.rain <= 0) (hazards.push(...spawnRain(Math.random)), (timers.rain = p.rainEvery));
    }

    function update(dt) {
      if (phase === 'over') return;
      t += dt;
      pt += dt;
      shake = Math.max(0, shake - dt * 30);
      squash += (1 - squash) * Math.min(1, dt * 12);
      const p = levelParams(level);
      const moving = phase === 'play' || phase === 'dead';
      if (moving) beltOffset += p.conveyor * dt;

      for (const h of hazards) {
        const waiting = age(h) < 0;
        h.t += dt;
        if (waiting && age(h) >= 0) {
          core.sfx(h.kind === 'bug' ? SOUNDS.bug : SOUNDS.zap);
          if (h.kind !== 'bug') shake = Math.max(shake, 3);
        }
        if (phase === 'play' && hits(h, x)) die();
      }
      hazards = hazards.filter((h) => !done(h));

      if (phase === 'intro') {
        x += (START_X - x) * Math.min(1, dt * 4); // revient au centre avant de commencer
        if (pt > T_INTRO) setPhase('play');
      } else if (phase === 'play') {
        x += (core.input.held ? p.conveyor - p.run : p.conveyor) * dt;
        pressing = x <= PRESS_X;
        if (pressing) {
          x = PRESS_X;
          gauge += p.fill * dt;
          zapT -= dt;
          if (zapT <= 0) {
            core.sfx([{ freq: 400 + gauge * 900, dur: 0.05, type: 'square', vol: 0.08 }]); // monte avec la jauge
            zapT = 0.09;
          }
        }
        if (x >= DEATH_X) die();
        else if (gauge >= 1) {
          score++;
          level++;
          gauge = 0;
          pressing = false;
          hazards = [];
          resetTimers();
          pop = { text: 'BZZZT !', color: '#ffd23f', t0: t };
          squash = 1.3;
          core.sfx('win');
          core.buzz(60);
          setPhase('clear');
        } else spawn(p, dt);
      } else if (phase === 'clear' && pt > T_CLEAR) {
        pop = { text: `NIVEAU ${level + 1}`, color: '#ffd23f', t0: t };
        setPhase('intro');
      } else if (phase === 'dead') {
        x = Math.min(x + p.conveyor * dt, DEATH_X); // le corps est emporté par le tapis
        if (pt > T_DEATH) {
          setPhase('over');
          core.sfx('lose');
          core.gameOver(score);
        }
      }
    }

    function render() {
      ctx.save();
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawBackground(ctx, level);
      drawSpikes(ctx);
      drawBelt(ctx, beltOffset);
      drawButton(ctx, pressing && phase === 'play', t);
      for (const h of hazards) drawHazard(ctx, h, t);

      const dead = phase === 'dead' || phase === 'over';
      const held = phase === 'play' && core.input.held;
      const nearSpikes = x > DEATH_X - 140;
      const pose = dead ? 'dead' : phase === 'clear' ? 'jump' : held ? 'run' : nearSpikes ? 'panic' : 'idle';
      // Électrocuté : clignote ; sinon halo néon.
      const color = dead && Math.sin(t * 40) > 0 ? '#ffffff' : `hsl(${hue(level)} 100% 75%)`;
      ctx.shadowColor = color;
      ctx.shadowBlur = 14;
      drawStickman(ctx, {
        x, y: GROUND, h: 56, t, pose, flip: held || pressing, squash,
        sweat: nearSpikes && !dead, color, ink: C.ink,
      });
      ctx.shadowBlur = 0;
      ctx.restore();

      drawHud(ctx, level, gauge);
      if (pop) drawPop(ctx, pop, t, W / 2, 150, 52);
    }

    return {
      start: () => core.loop.start(update, render),
      get x() { return x; }, // lus par les tests
      get hazards() { return hazards; },
    };
  },
};
