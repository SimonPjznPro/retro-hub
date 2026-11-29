import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import {
  W, H, GROUND, PRESS_X, DEATH_X, age, hits, done, levelParams,
  spawnBug, spawnArc, spawnFloor, spawnRain, SPIKES_X, BUTTON_X, zone,
} from './hazards.js';
import {
  C, HUD, ready, drawBackground, drawBelt, drawButton, drawSpikes, drawHazard, drawHud, drawBug, bolt, glowAt,
} from './draw.js';
import { createFx } from './fx.js';

// Mr. Nope! : un tapis roulant emporte le stickman vers un mur à pics.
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
  title: 'Mr. Nope!',
  mode: 'solo',
  orientation: 'landscape',
  size: { w: W, h: H },
  bg: '#0e0f12',
  ready,

  thumb(ctx, w) {
    const k = w / 360;
    ctx.save();
    ctx.scale(k, k);
    ctx.translate(-20, -100);
    drawBackground(ctx, 0);
    drawBelt(ctx, 0);
    drawSpikes(ctx);
    drawButton(ctx, true, 0.3);
    drawBug(ctx, 250, 200, 0.1, 1.6);
    drawStickman(ctx, { x: 160, y: GROUND, h: 80, pose: 'run', t: 0.15, flip: true, color: C.man, sweat: true });
    ctx.restore();
  },

  create(core) {
    const { ctx } = core;
    let level = 0, score = 0, gauge = 0, x = START_X, t = 0, beltOffset = 0;
    let phase = 'intro', pt = 0; // intro -> play -> clear -> intro ... ; play -> dead -> over
    let hazards = [], timers = {}, pressing = false, zapT = 0, shake = 0, squash = 1;
    let pop = { text: 'NIVEAU 1', color: '#ffd23f', t0: 0 };
    const fx = createFx();
    let cause = null, flash = 0, smokeT = 0; // cause de la mort : 'zap' ou 'spikes'
    const smears = []; // traînées de sang laissées sur les pics

    const setPhase = (p) => {
      phase = p;
      pt = 0;
    };
    const resetTimers = () => {
      const p = levelParams(level);
      timers = { bug: p.bugEvery, arc: p.arcEvery, floor: p.floorEvery, rain: p.rainEvery };
    };
    resetTimers();

    function die(how) {
      setPhase('dead');
      cause = how;
      shake = 14;
      pop = { text: 'NOOON !', color: C.red, t0: t };
      core.sfx('hit');
      if (how === 'zap') {
        core.sfx(SOUNDS.zap);
        flash = 1;
        fx.emit(x, GROUND - 28, 40, { color: C.spark, spread: Math.PI * 2, speed: 380, life: 0.5, size: 1.6, glow: true, floor: GROUND });
      } else {
        core.sfx(SOUNDS.bug);
        fx.emit(SPIKES_X - 10, GROUND - 30, 36, { color: C.blood, a: Math.PI, spread: 2.4, speed: 260, life: 0.8, size: 2.2, floor: GROUND + 2 });
        for (let i = 0; i < 5; i++) smears.push([GROUND - 50 + Math.random() * 40, 6 + Math.random() * 10, 10 + Math.random() * 30]);
      }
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
      flash = Math.max(0, flash - dt * 4);
      fx.update(dt);
      squash += (1 - squash) * Math.min(1, dt * 12);
      const p = levelParams(level);
      const moving = phase === 'play' || phase === 'dead';
      if (moving) beltOffset += p.conveyor * dt;

      for (const h of hazards) {
        const waiting = age(h) < 0;
        h.t += dt;
        if (waiting && age(h) >= 0) {
          core.sfx(h.kind === 'bug' ? SOUNDS.bug : SOUNDS.zap);
          if (h.kind === 'bug') fx.emit(h.x, GROUND - 2, 14, { color: C.goo, spread: 2.2, speed: 160, life: 0.5, size: 2.2, floor: GROUND + 2 });
          else {
            shake = Math.max(shake, 3);
            flash = Math.max(flash, 0.6);
          }
        }
        // Étincelles qui jaillissent des zones électrifiées
        if (h.kind !== 'bug' && age(h) >= 0 && age(h) < 0.6 && Math.random() < 0.5) {
          const [a, b] = zone(h);
          fx.emit(a + Math.random() * (b - a), GROUND, 2, { color: C.spark, speed: 260, life: 0.4, size: 1.5, glow: true, floor: GROUND });
        }
        if (phase === 'play' && hits(h, x)) die('zap');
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
          if (Math.random() < 0.3) fx.emit(BUTTON_X + 20, GROUND - 30, 1, { color: C.spark, a: -0.6, spread: 1.6, speed: 220, life: 0.35, size: 1.4, glow: true, floor: GROUND });
          zapT -= dt;
          if (zapT <= 0) {
            core.sfx([{ freq: 400 + gauge * 900, dur: 0.05, type: 'square', vol: 0.08 }]); // monte avec la jauge
            zapT = 0.09;
          }
        }
        if (x >= DEATH_X) die('spikes');
        else if (gauge >= 1) {
          score++;
          level++;
          gauge = 0;
          pressing = false;
          hazards = [];
          resetTimers();
          pop = { text: 'BZZZT !', color: '#ffd23f', t0: t };
          flash = 0.8;
          fx.emit(550, HUD - 20, 40, { color: C.spark, spread: Math.PI * 2, speed: 300, life: 0.6, size: 1.6, glow: true, floor: GROUND });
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
        if (cause === 'zap' && (smokeT -= dt) <= 0) {
          fx.emit(x, GROUND - 30, 1, { color: 'rgba(90,90,95,.5)', speed: 30, life: 1, size: 5, g: -60 });
          smokeT = 0.06;
        }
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
      // Sang sur les pics (mort par les pics)
      ctx.fillStyle = C.blood;
      for (const [y, w, len] of smears) ctx.fillRect(SPIKES_X - 14, y, w, len);

      const dead = phase === 'dead' || phase === 'over';
      const held = phase === 'play' && core.input.held;
      const nearSpikes = x > DEATH_X - 140;
      const pose = dead ? 'dead' : phase === 'clear' ? 'jump' : held ? 'run' : nearSpikes ? 'panic' : 'idle';
      // Ombre au sol
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath();
      ctx.ellipse(x, GROUND + 2, 16, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      // Électrocuté : alterne squelette clair / silhouette sombre, entouré d'arcs
      const zapped = dead && cause === 'zap' && pt < 0.8;
      const color = zapped ? (Math.sin(t * 50) > 0 ? '#ffffff' : '#1a1a1a') : dead && cause === 'zap' ? '#2a2a2c' : C.man;
      drawStickman(ctx, {
        x, y: GROUND, h: 56, t, pose, flip: held || pressing, squash: dead && cause === 'spikes' ? 0.85 : squash,
        sweat: nearSpikes && !dead, color,
      });
      if (zapped) {
        glowAt(ctx, x, GROUND - 28, 70, 'rgba(160,240,255,.9)', 0.5);
        for (let i = 0; i < 3; i++) bolt(ctx, x - 14 + i * 14, GROUND - 56, x + 14 - i * 14, GROUND, t + i, { width: 1.5, amp: 9, branches: 1 });
      }
      fx.draw(ctx);
      ctx.restore();
      if (flash) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = `rgba(150,220,255,${flash * 0.25})`;
        ctx.fillRect(0, 0, W, H);
        ctx.restore();
      }

      drawHud(ctx, level, gauge, t);
      if (pop) drawPop(ctx, pop, t, W / 2, 150, 52);
    }

    return {
      start: () => core.loop.start(update, render),
      get x() { return x; }, // lus par les tests
      get hazards() { return hazards; },
    };
  },
};
