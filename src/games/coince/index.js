import { drawStickman } from '../../core/stickman.js';
import { drawPop } from '../../core/pop.js';
import { makeLevel, COLS, NEED } from './levels.js';
import {
  W, H, CW, U, BASE, BAR, C,
  floorY, ceilY, drawCorridor, drawJaws, drawSparks, drawHint, drawHud, drawButtons,
} from './draw.js';

// Mr. Squeeze! : deux mâchoires en escalier se referment, il faut se glisser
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
// Halo autour du stickman (shadowBlur : un seul petit dessin, ça reste léger).
function glow(ctx, draw) {
  ctx.save();
  ctx.shadowColor = C.cyan;
  ctx.shadowBlur = 14;
  draw();
  ctx.restore();
}

const T_ENTER = 0.35, T_SLAM = 0.08, T_RESULT = 0.8, T_EXIT = 0.3;

export default {
  id: 'coince',
  title: 'Mr. Squeeze!',
  mode: 'solo',
  orientation: 'portrait',
  size: { w: W, h: H },
  bg: C.bg,

  thumb(ctx, w) {
    const lvl = { floor: [1, 2, 0, 0, 1, 2, 1], ceil: [1, 2, 0, 2, 1, 2, 1] };
    ctx.save();
    ctx.scale(w / W, w / W);
    ctx.translate(0, 200 - BASE);
    drawCorridor(ctx);
    drawJaws(ctx, lvl, 50);
    glow(ctx, () => drawStickman(ctx, { x: 3.5 * CW, y: floorY(lvl, 3, 50), h: 70, pose: 'panic', t: 0.3, color: C.man, sweat: true }));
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
    let sparks = [], flash = 0;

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
      flash = 1;
      burst();
      core.sfx(SLAM);
      if (safe) {
        passed++;
        stage++;
        pop = { text: 'OUF !', color: C.cyan, t0: t };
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

    // Gerbe d'étincelles le long de la ligne de contact des mâchoires.
    function burst() {
      for (let c = 0; c < COLS; c++) {
        const y = (ceilY(lvl, c, 0) + floorY(lvl, c, 0)) / 2;
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 150 + Math.random() * 250;
          sparks.push({ x: c * CW + Math.random() * CW, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
            life: 0.3 + Math.random() * 0.3, color: Math.random() < 0.5 ? C.cyan : C.pink });
        }
      }
    }

    function update(dt) {
      t += dt;
      pt += dt;
      x += (col * CW + CW / 2 - x) * Math.min(1, dt * 30);
      hF += (lvl.floor[col] * U - hF) * Math.min(1, dt * 30);
      squash += (1 - squash) * Math.min(1, dt * 12);
      shake = Math.max(0, shake - dt * 40);
      pressT -= dt;
      flash = Math.max(0, flash - dt * 5);
      for (const s of sparks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 900 * dt;
        s.life -= dt;
      }
      sparks = sparks.filter((s) => s.life > 0);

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
      const heat = phase === 'wait' ? Math.max(0, 1 - timeLeft / 0.4) : phase === 'slam' ? 1 : 0;

      const man = { x, y: BASE - hF + d / 2, h: MAN_H, t, flip, squash, color: C.man };
      if (crushed) {
        // Aplati comme une crêpe, dessiné par-dessus les murs pour qu'on le voie.
        drawJaws(ctx, lvl, d, heat, t);
        const room = (lvl.ceil[col] - lvl.floor[col]) * U + d;
        glow(ctx, () => drawStickman(ctx, { ...man, pose: 'dead', squash: Math.max(0.15, room / MAN_H) }));
      } else {
        const moving = Math.abs(x - (col * CW + CW / 2)) > 2;
        const late = phase === 'wait' && timeLeft < 0.4;
        const pose = phase === 'result' ? 'squash' : moving ? 'run' : late ? 'panic' : 'idle';
        glow(ctx, () => drawStickman(ctx, { ...man, pose, sweat: late || phase === 'result' }));
        drawJaws(ctx, lvl, d, heat, t);
      }
      if (stage === 1 && (phase === 'enter' || phase === 'wait')) drawHint(ctx, lvl, d);
      drawSparks(ctx, sparks);
      if (pop) drawPop(ctx, pop, t, W / 2, 190);
      ctx.restore();
      if (flash) {
        ctx.fillStyle = `rgba(255,255,255,${flash * 0.35})`;
        ctx.fillRect(0, 0, W, H);
      }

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
