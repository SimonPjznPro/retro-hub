import { drawStickman } from '../../core/stickman.js';

// Labo : bac à sable pour tester les modules core sur téléphone (inputs, sons, poses, game over).
const W = 360, H = 640, COLS = 5, CELL = W / COLS, GROUND = 500;

export default {
  id: 'labo',
  title: 'Labo',
  mode: 'solo',
  orientation: 'portrait',
  size: { w: W, h: H },
  bg: '#16161d',

  thumb(ctx, w, h) {
    drawStickman(ctx, { x: w / 2, y: h * 0.85, h: h * 0.6, pose: 'jump' });
  },

  create(core) {
    const { ctx } = core;
    let col = 2, x = col * CELL + CELL / 2, y = 0, vy = 0;
    let t = 0, score = 0, squash = 1, flip = false, holdTime = 0, dying = -1;

    const move = (d) => {
      col = Math.max(0, Math.min(COLS - 1, col + d));
      flip = d < 0;
      squash = 1.15;
      core.sfx('move');
    };
    core.on('left', () => move(-1));
    core.on('right', () => move(1));
    core.on('up', () => {
      if (y < 0) return;
      vy = -750;
      squash = 1.3;
      core.sfx('jump');
    });
    core.on('tap', () => {
      score++;
      squash = 0.7;
      core.sfx('blip');
    });
    core.on('down', () => {
      if (dying >= 0) return;
      dying = 0;
      core.input.enabled = false; // plus de contrôle pendant l'animation de mort
      core.sfx('hit');
      core.buzz(120);
    });

    function update(dt) {
      t += dt;
      x += (col * CELL + CELL / 2 - x) * Math.min(1, dt * 25); // glisse vite vers la case
      vy += 2400 * dt;
      y = Math.min(0, y + vy * dt);
      if (y === 0 && vy > 0) {
        if (vy > 300) squash = 0.75; // atterrissage écrasé
        vy = 0;
      }
      squash += (1 - squash) * Math.min(1, dt * 14);
      holdTime = core.input.held ? holdTime + dt : 0;
      if (dying >= 0 && (dying += dt) > 0.8) {
        core.sfx('lose');
        core.gameOver(score);
      }
    }

    function pose() {
      if (dying >= 0) return 'dead';
      if (y < 0) return 'jump';
      if (holdTime > 1.2) return 'panic';
      if (holdTime > 0.25) return 'run';
      if (squash < 0.9) return 'squash';
      return 'idle';
    }

    function render() {
      ctx.fillStyle = '#16161d';
      ctx.fillRect(0, 0, W, H);
      // colonnes et sol
      for (let i = 0; i < COLS; i++) {
        ctx.fillStyle = i % 2 ? '#1d1d27' : '#23232e';
        ctx.fillRect(i * CELL, GROUND - 40, CELL, 40);
      }
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(0, GROUND, W, 4);

      const shake = dying >= 0 && dying < 0.25 ? (Math.random() - 0.5) * 12 : 0;
      drawStickman(ctx, { x: x + shake, y: GROUND + y, h: 90, pose: pose(), t, flip, squash });

      ctx.fillStyle = '#f4f4f8';
      ctx.textAlign = 'center';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.fillText(score, W / 2, 130);
      ctx.font = '15px system-ui, sans-serif';
      ctx.globalAlpha = 0.6;
      ['Swipe ← → : bouger   ↑ : sauter', 'Tap : +1   Maintenir : courir puis paniquer', '↓ : game over'].forEach((l, i) =>
        ctx.fillText(l, W / 2, 570 + i * 22));
      ctx.globalAlpha = 1;
    }

    return { start: () => core.loop.start(update, render) };
  },
};
