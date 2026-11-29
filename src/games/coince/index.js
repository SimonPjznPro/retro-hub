import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import { makeLevel, COLS, NEED } from './levels.js';
import {
  W, H, CW, U, BASE, BAR, C,
  floorY, drawCorridor, drawJaws, drawHint, drawHud, drawButtons,
} from './draw.js';

// M. Coincé!! : deux mâchoires en escalier se referment, il faut se glisser
// dans la seule cavité assez grande avant l'écrasement.

const OPEN = 220; // écart des mâchoires au début d'un niveau
const FAR = 760; // mâchoires hors de l'écran
const LIVES = 2;
const MAN_H = 42; // taille du stickman (tient dans une cavité de NEED crans)
const SLAM = [
  { type: 'noise', dur: 0.18, vol: 0.4 },
  { freq: 110, to: 45, dur: 0.25, type: 'square', vol: 0.3 },
];

// Durées des phases (secondes).
const T_ENTER = 0.35, T_SLAM = 0.08, T_RESULT = 0.8, T_EXIT = 0.3;

export default {
  id: 'coince',
  title: 'M. Coincé!!',
  mode: 'solo',
  orientation: 'portrait',
  size: { w: W, h: H },
  bg: C.wall,

  thumb(ctx, w) {
    const lvl = { floor: [1, 2, 0, 0, 1, 2, 1], ceil: [1, 2, 0, 2, 1, 2, 1] };
    ctx.save();
    ctx.scale(w / W, w / W);
    ctx.translate(0, 200 - BASE);
    drawCorridor(ctx);
    drawJaws(ctx, lvl, 50);
    drawStickman(ctx, { x: 3.5 * CW, y: floorY(lvl, 3, 50), h: 70, pose: 'panic', t: 0.3, color: C.ink, ink: C.fg, sweat: true });
    ctx.restore();
  },

  create(core) {
    const { ctx } = core;
    let stage = 1, lives = LIVES, passed = 0;
    let col = Math.floor(COLS / 2), x = col * CW + CW / 2, hF = 0; // hF : hauteur du sol lissée (px)
    let lvl = makeLevel(stage, col);
    let phase = 'enter', pt = 0, t = 0, d = FAR;
    let crushed = false, squash = 1, flip = false, shake = 0, pop = null;
    let pressed = 0, pressT = 0, onButton = false, nextTick = 0;

    const setPhase = (p) => {
      phase = p;
      pt = 0;
    };

    function move(dir) {
      pressed = dir;
      pressT = 0.12;
      if (phase !== 'enter' && phase !== 'wait') return;
      flip = dir < 0;
      const c = col + dir;
      if (c < 0 || c >= COLS) {
        squash = 0.8; // se cogne au bord
        core.sfx('blip');
        return;
      }
      col = c;
      squash = 1.2;
      core.sfx('move');
    }

    // Boutons en bas : réaction dès l'appui. Ailleurs : swipe. (Les deux à la fois = double pas.)
    core.on('press', (p) => {
      if (!p || p.y < BAR) return;
      onButton = true;
      move(p.x < W / 2 ? -1 : 1);
    });
    core.on('release', () => (onButton = false));
    core.on('left', () => onButton || move(-1));
    core.on('right', () => onButton || move(1));

    function resolve() {
      const safe = lvl.ceil[col] - lvl.floor[col] >= NEED;
      shake = 12;
      core.sfx(SLAM);
      if (safe) {
        passed++;
        stage++;
        pop = { text: 'OUF !', color: C.edge, t0: t };
        core.sfx('win');
        core.buzz(40);
      } else {
        crushed = true;
        lives--;
        pop = { text: 'AÏE !', color: C.red, t0: t };
        core.sfx('hit');
        core.buzz(200);
      }
      setPhase('result');
    }

    function update(dt) {
      t += dt;
      pt += dt;
      x += (col * CW + CW / 2 - x) * Math.min(1, dt * 30);
      hF += (lvl.floor[col] * U - hF) * Math.min(1, dt * 30);
      squash += (1 - squash) * Math.min(1, dt * 12);
      shake = Math.max(0, shake - dt * 40);
      pressT -= dt;

      if (phase === 'enter') {
        const p = Math.min(1, pt / T_ENTER);
        d = OPEN + (FAR - OPEN) * (1 - p) ** 3;
        if (p === 1) {
          setPhase('wait');
          nextTick = lvl.time - 1.5;
        }
      } else if (phase === 'wait') {
        const p = Math.min(1, pt / lvl.time);
        d = OPEN * (1 - 0.35 * p * p); // les murs avancent de plus en plus vite
        if (p > 0.7) shake = Math.max(shake, 1.5); // grondement
        if (pt >= nextTick) {
          core.sfx([{ freq: 700 + (pt / lvl.time) * 500, dur: 0.04, vol: 0.12 }]); // tic-tac final
          nextTick += 0.5;
        }
        if (p === 1) setPhase('slam');
      } else if (phase === 'slam') {
        d = OPEN * 0.65 * Math.max(0, 1 - pt / T_SLAM);
        if (pt >= T_SLAM) resolve();
      } else if (phase === 'result') {
        if (pt >= T_RESULT) {
          if (lives > 0) setPhase('exit');
          else {
            setPhase('over');
            core.sfx('lose');
            core.gameOver(passed);
          }
        }
      } else if (phase === 'exit') {
        const p = Math.min(1, pt / T_EXIT);
        d = FAR * p * p;
        if (p === 1) {
          lvl = makeLevel(stage, col);
          crushed = false;
          setPhase('enter');
        }
      }
    }

    function render() {
      const timeLeft = phase === 'wait' ? 1 - pt / lvl.time : phase === 'enter' ? 1 : 0;
      ctx.save();
      if (shake) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawCorridor(ctx);

      const man = { x, y: BASE - hF + d / 2, h: MAN_H, t, flip, squash, color: C.ink, ink: C.fg };
      if (crushed) {
        // Aplati comme une crêpe, dessiné par-dessus les murs pour qu'on le voie.
        drawJaws(ctx, lvl, d);
        const room = (lvl.ceil[col] - lvl.floor[col]) * U + d;
        drawStickman(ctx, { ...man, pose: 'dead', squash: Math.max(0.15, room / MAN_H) });
      } else {
        const moving = Math.abs(x - (col * CW + CW / 2)) > 2;
        const late = phase === 'wait' && timeLeft < 0.4;
        const pose = phase === 'result' ? 'squash' : moving ? 'run' : late ? 'panic' : 'idle';
        drawStickman(ctx, { ...man, pose, sweat: late || phase === 'result' });
        drawJaws(ctx, lvl, d);
      }
      if (stage === 1 && (phase === 'enter' || phase === 'wait')) drawHint(ctx, lvl, d);
      if (pop) drawPop(ctx, pop, t, W / 2, 190);
      ctx.restore();

      drawHud(ctx, stage, lives, timeLeft);
      drawButtons(ctx, pressT > 0 ? pressed : 0);
    }

    return {
      start: () => core.loop.start(update, render),
      get level() { return lvl; }, // lus par les tests
      get col() { return col; },
    };
  },
};
