import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, KINDS, ORDER, covers, done, makeWave, waveParams, pillarExt } from '../src/games/ouille/threats.js';
import ouille from '../src/games/ouille/index.js';

const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const at = (kind, dir, e) => ({ kind, axis: 'row', index: 0, dir, mul: 1, warn: 0.5, t: 0.5 + e });

test('Mr. Ouch : rien ne touche pendant l\'avertissement', () => {
  for (const kind of ORDER) for (let k = 0; k < N; k++) assert.equal(covers(at(kind, 1, -0.01), k), false, kind);
});

test('Mr. Ouch : un projectile traverse toute la ligne puis se termine', () => {
  for (const kind of ['rock', 'cannon', 'missile', 'gunner']) {
    for (const dir of [1, -1]) {
      const hit = new Set();
      let e = 0;
      while (!done(at(kind, dir, e))) {
        for (let k = 0; k < N; k++) if (covers(at(kind, dir, e), k)) hit.add(k);
        e += 1 / 60;
        assert.ok(e < 10, `${kind} ne finit jamais`);
      }
      assert.equal(hit.size, N, `${kind} dir ${dir} doit balayer toutes les cases`);
    }
  }
});

test('Mr. Ouch : laser = toute la ligne, brièvement', () => {
  assert.ok([...Array(N).keys()].every((k) => covers(at('laser', 1, 0.1), k)));
  assert.ok(done(at('laser', 1, KINDS.laser.life + 0.01)));
});

test('Mr. Ouch : vagues équitables (une case sûre à 1-2 pas, la case du joueur menacée)', () => {
  const rand = lcg(5);
  for (let level = 0; level < 10; level++) {
    for (let wave = 0; wave < 6; wave++) {
      for (let n = 0; n < 40; n++) {
        const player = { c: Math.floor(rand() * N), r: Math.floor(rand() * N) };
        const ths = makeWave(level, wave, player, rand);
        assert.equal(ths.length, waveParams(level, wave).count);
        if (level < ORDER.length) assert.ok(ths.every((th) => th.kind === ORDER[level]));
        const threatened = (c, r) => ths.some((th) => (th.axis === 'row' ? th.index === r : th.index === c));
        assert.ok(threatened(player.c, player.r), 'le joueur doit bouger');
        let safe = false;
        for (let c = 0; c < N; c++) for (let r = 0; r < N; r++) {
          const dist = Math.abs(c - player.c) + Math.abs(r - player.r);
          if (dist <= 2 && !threatened(c, r)) safe = true;
        }
        assert.ok(safe, `aucune case sûre proche (niveau ${level}, vague ${wave})`);
      }
    }
  }
});

test('Mr. Ouch : les vagues grossissent et accélèrent', () => {
  assert.ok(waveParams(0, 5).count > waveParams(0, 0).count);
  assert.ok(waveParams(0, 5).mul > waveParams(0, 0).mul);
  assert.ok(waveParams(3, 0).mul > waveParams(0, 0).mul);
});

// Partie simulée : faux core qui capture update() et les handlers.
function play(bot) {
  const h = {};
  let update, over = null, calls = 0;
  const core = {
    ctx: null, on: (type, fn) => (h[type] = fn), sfx() {}, buzz() {},
    loop: { start: (u) => (update = u) }, gameOver: (s) => ((over = s), calls++),
  };
  const game = ouille.create(core);
  game.start();
  for (let i = 0; i < 60 * 900 && over === null; i++) {
    bot(game, h);
    update(1 / 60);
  }
  for (let i = 0; i < 120; i++) update(1 / 60); // après la mort, plus rien ne doit se passer
  assert.ok(calls <= 1, 'gameOver appelé plusieurs fois');
  return over;
}

// Bot "humain" : vise la case non menacée la plus proche. Il lui faut `see` frames pour
// repérer chaque nouvelle vague, puis `step` frames entre deux pas.
function fleeBot(see, step) {
  let wait = 0, prev = 0;
  return (game, h) => {
    if (game.threats.length && !prev) wait = see;
    prev = game.threats.length;
    if (--wait > 0) return;
    const { c, r } = game.player;
    const threatened = (cc, rr) => game.threats.some((th) => (th.axis === 'row' ? rr === th.index : cc === th.index));
    if (!threatened(c, r)) return;
    let best = null;
    for (let cc = 0; cc < N; cc++) for (let rr = 0; rr < N; rr++) {
      const d = Math.abs(cc - c) + Math.abs(rr - r);
      if (!threatened(cc, rr) && (!best || d < best.d)) best = { cc, rr, d };
    }
    if (!best) return;
    if (best.cc !== c) h[best.cc > c ? 'right' : 'left']();
    else h[best.rr > r ? 'down' : 'up']();
    wait = step;
  };
}

test('Mr. Ouch : sans bouger on perd dès la première vague', () => {
  assert.equal(play(() => {}), 0);
});

test('Mr. Ouch : un bot qui fuit passe plusieurs vagues', () => {
  // Réflexes humains (≈ 340 ms pour repérer, 180 ms par pas) : passe les premiers niveaux,
  // mais finit toujours par perdre (pas de partie infinie).
  const score = play(fleeBot(21, 11));
  assert.ok(score !== null && score >= 12, `score ${score}`);
});

test('Mr. Ouch : deux piliers qui se croisent, le second bute contre le premier', () => {
  const { life } = KINDS.pillar;
  // Ligne 2 de gauche à droite (part en premier), colonne 3 de haut en bas (part après).
  const row = { kind: 'pillar', axis: 'row', index: 2, dir: 1, mul: 1, warn: 0, t: 0 };
  const col = { kind: 'pillar', axis: 'col', index: 3, dir: 1, mul: 1, warn: 0, t: -0.1 };
  const all = [row, col];
  let maxCol = 0, maxRow = 0;
  for (let e = 0; e < life; e += 1 / 120) {
    row.t = e;
    col.t = e - 0.1;
    maxCol = Math.max(maxCol, pillarExt(col, all));
    maxRow = Math.max(maxRow, pillarExt(row, all));
  }
  assert.ok(maxRow > N - 0.01, 'le premier traverse tout');
  assert.ok(Math.abs(maxCol - (row.index + 0.5 - 0.45)) < 0.01, `le second s'arrête contre lui (${maxCol})`);
  // Le second ne touche donc pas la case au-delà du croisement
  row.t = life / 2; col.t = life / 2 - 0.1;
  assert.equal(covers(col, 4, all), false);
  assert.equal(covers(col, 1, all), true);
});
