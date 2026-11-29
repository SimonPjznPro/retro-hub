import { drawStickman } from '../../core/stickman.js';
import { interpolate } from '../../core/netutil.js';

// Labo réseau : outil de test du module réseau (et modèle pour Doodle Brigade).
// Chaque joueur déplace son stickman en glissant le doigt. Hôte qui fait autorité :
//  - client -> hôte : in { x, y } (cible), ping { at }
//  - hôte -> tous   : state { p: [[id, x, y, couleur], ...] } 20 fois par seconde, pong { at }
// Les clients affichent l'état avec 100 ms de retard en interpolant entre deux instantanés.
const W = 400, H = 400;
const SPEED = 260; // px/s
const SEND_EVERY = 0.05; // 20 Hz
const DELAY = 100; // ms de retard d'affichage côté client
const COLORS = ['#ffd23f', '#ff5d73', '#4cc9f0', '#80ed99', '#c77dff', '#ff9f1c'];

export default {
  id: 'reseau',
  title: 'Labo réseau',
  mode: 'multi',
  orientation: 'any',
  size: { w: W, h: H },
  bg: '#16161d',

  thumb(ctx, w) {
    COLORS.slice(0, 3).forEach((color, i) =>
      drawStickman(ctx, { x: w * (0.25 + i * 0.25), y: w * (0.7 + (i % 2) * 0.1), h: w * 0.35, pose: i === 1 ? 'jump' : 'idle', t: i, color, ink: '#16161d' }));
    ctx.strokeStyle = '#f4f4f8';
    ctx.lineWidth = w * 0.025;
    for (const r of [0.08, 0.15, 0.22]) {
      ctx.beginPath();
      ctx.arc(w / 2, w * 0.3, w * r, -Math.PI * 0.8, -Math.PI * 0.2);
      ctx.stroke();
    }
  },

  create(core) {
    const { ctx, room } = core;
    const me = room.id;
    const signal = core.signal;
    let t = 0, sendT = 0, pingT = 0, inputT = 0, rtt = null;

    // Hôte : état officiel. Client : instantanés reçus.
    const state = new Map(); // id -> { x, y, tx, ty, c }
    const snaps = []; // { time, players: Map id -> [x, y, c] }

    function ensure(id) {
      if (!state.has(id)) {
        const used = new Set([...state.values()].map((p) => p.c));
        const c = COLORS.findIndex((_, i) => !used.has(i));
        const x = 60 + Math.random() * (W - 120), y = 120 + Math.random() * (H - 180);
        state.set(id, { x, y, tx: x, ty: y, c: Math.max(0, c) });
      }
      return state.get(id);
    }

    // Glisser le doigt = nouvelle cible (le stage capture le pointeur, on l'écoute donc lui).
    const stage = core.canvas.parentElement;
    const aim = (e) => {
      if (e.type === 'pointermove' && !e.buttons && e.pointerType === 'mouse') return;
      const { x, y } = core.toLocal(e.clientX, e.clientY);
      if (room.isHost) Object.assign(ensure(me), { tx: x, ty: y });
      else if (t - inputT > 0.033 || e.type === 'pointerdown') {
        inputT = t;
        room.send({ t: 'in', x, y });
      }
    };
    stage.addEventListener('pointerdown', aim, { signal });
    stage.addEventListener('pointermove', aim, { signal });

    room.on('message', ({ from, data }) => {
      if (data?.t === 'ping') room.send({ t: 'pong', at: data.at }, from);
      else if (data?.t === 'pong') rtt = performance.now() - data.at;
      else if (room.isHost && data?.t === 'in') Object.assign(ensure(from), { tx: +data.x || 0, ty: +data.y || 0 });
      else if (!room.isHost && data?.t === 'state') {
        snaps.push({ time: performance.now(), players: new Map(data.p.map(([id, x, y, c]) => [id, [x, y, c]])) });
        if (snaps.length > 30) snaps.shift();
      }
    }, signal);
    if (room.isHost) {
      ensure(me);
      for (const id of room.peers()) ensure(id);
      room.on('join', ensure, signal);
      room.on('leave', (id) => state.delete(id), signal);
    }

    function update(dt) {
      t += dt;
      if (room.isHost) {
        for (const p of state.values()) {
          const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
          const step = Math.min(d, SPEED * dt);
          if (d > 0.5) {
            p.x += (dx / d) * step;
            p.y += (dy / d) * step;
          }
        }
        if ((sendT -= dt) <= 0) {
          sendT = SEND_EVERY;
          room.send({ t: 'state', p: [...state].map(([id, p]) => [id, Math.round(p.x), Math.round(p.y), p.c]) });
        }
      } else if ((pingT -= dt) <= 0) {
        pingT = 1;
        room.send({ t: 'ping', at: performance.now() });
      }
    }

    // Liste à afficher : [id, x, y, couleur, en mouvement ?]
    function players() {
      if (room.isHost) return [...state].map(([id, p]) => [id, p.x, p.y, p.c, Math.hypot(p.tx - p.x, p.ty - p.y) > 2]);
      const last = snaps[snaps.length - 1];
      if (!last) return [];
      const at = performance.now() - DELAY;
      return [...last.players].map(([id, [, , c]]) => {
        const [x, y] = interpolate(snaps, at, (s) => s.players.get(id));
        const prev = interpolate(snaps, at - 50, (s) => s.players.get(id));
        return [id, x, y, c, Math.hypot(x - prev[0], y - prev[1]) > 1];
      });
    }

    function render() {
      ctx.fillStyle = '#16161d';
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = '#23232e';
      ctx.lineWidth = 1;
      for (let i = 40; i < W; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, H);
        ctx.moveTo(0, i);
        ctx.lineTo(W, i);
        ctx.stroke();
      }
      ctx.textAlign = 'center';
      ctx.font = 'bold 12px system-ui, sans-serif';
      for (const [id, x, y, c, moving] of players()) {
        drawStickman(ctx, { x, y, h: 44, pose: moving ? 'run' : 'idle', t: t + c, color: COLORS[c], ink: '#16161d' });
        ctx.fillStyle = id === me ? '#ffffff' : COLORS[c];
        ctx.fillText((room.names?.get(id) ?? '…') + (id === me ? ' (toi)' : ''), x, y - 52);
      }
      ctx.fillStyle = '#f4f4f8';
      ctx.textAlign = 'left';
      ctx.font = 'bold 14px system-ui, sans-serif';
      const n = room.isHost ? state.size : (snaps[snaps.length - 1]?.players.size ?? 0);
      ctx.fillText(`Partie ${room.code} · ${n} joueur${n > 1 ? 's' : ''}`, 12, 24);
      ctx.fillText(room.isHost ? 'Tu es l\'hôte' : rtt === null ? 'Ping : …' : `Ping : ${Math.round(rtt)} ms`, 12, 44);
      ctx.globalAlpha = 0.5;
      ctx.textAlign = 'center';
      ctx.fillText('Glisse ton doigt pour bouger', W / 2, H - 14);
      ctx.globalAlpha = 1;
    }

    return { start: () => core.loop.start(update, render) };
  },
};
