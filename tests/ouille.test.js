import { test } from 'node:test';
import assert from 'node:assert/strict';
import { N, KINDS, unlocked, covers, done, spawn } from '../src/games/ouille/threats.js';
import ouille from '../src/games/ouille/index.js';

const lcg = (s) => () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
const at = (kind, dir, t) => ({ kind, axis: 'row', index: 0, dir, t: KINDS[kind].warn + t });

test('M. Ouille : rien ne touche pendant l\'avertissement', () => {
  for (const kind of Object.keys(KINDS)) {
    const th = { kind, axis: 'row', index: 0, dir: 1, t: KINDS[kind].warn - 0.01 };
    for (let k = 0; k < N; k++) assert.equal(covers(th, k), false, kind);
  }
});

test('M. Ouille : un projectile traverse toute la ligne puis se termine', () => {
  for (const kind of ['rock', 'cannon', 'missile', 'gunner']) {
    for (const dir of [1, -1]) {
      const hit = new Set();
      let t = 0;
      while (!done(at(kind, dir, t))) {
        for (let k = 0; k < N; k++) if (covers(at(kind, dir, t), k)) hit.add(k);
        t += 1 / 60;
        assert.ok(t < 10, `${kind} ne finit jamais`);
      }
      assert.equal(hit.size, N, `${kind} dir ${dir} doit balayer toutes les cases`);
    }
  }
});

test('M. Ouille : laser = toute la ligne, brièvement', () => {
  assert.ok([...Array(N).keys()].every((k) => covers(at('laser', 1, 0.1), k)));
  assert.ok(done(at('laser', 1, KINDS.laser.life + 0.01)));
});

test('M. Ouille : déblocage progressif et tirs visés', () => {
  assert.deepEqual(unlocked(0), ['rock']);
  assert.equal(unlocked(1000).length, Object.keys(KINDS).length);
  const rand = lcg(3);
  for (let i = 0; i < 300; i++) {
    const th = spawn(1000, { c: 1, r: 4 }, rand);
    assert.ok(th.index >= 0 && th.index < N);
    if (KINDS[th.kind].aimed) assert.equal(th.index, th.axis === 'row' ? 4 : 1);
  }
});

// Partie simulée : faux core qui capture update() et les handlers.
function play(bot) {
  const h = {};
  let update, over = null;
  const core = {
    ctx: null, on: (type, fn) => (h[type] = fn), sfx() {}, buzz() {},
    loop: { start: (u) => (update = u) }, gameOver: (s) => (over = s),
  };
  const game = ouille.create(core);
  game.start();
  for (let i = 0; i < 60 * 600 && over === null; i++) {
    bot(game, h);
    update(1 / 60);
  }
  return over;
}

test('M. Ouille : sans bouger on finit par perdre', () => {
  assert.notEqual(play(() => {}), null);
});

test('M. Ouille : un bot qui fuit les lignes menacées tient bien plus longtemps', () => {
  const idle = play(() => {});
  // Bot simple : si sa case est sur une ligne menacée, va vers la case voisine la plus sûre.
  const score = play((game, h) => {
    const { c, r } = game.player;
    const danger = (cc, rr) => game.threats.filter((th) => (th.axis === 'row' ? rr === th.index : cc === th.index)).length;
    if (!danger(c, r)) return;
    const moves = [['left', c - 1, r], ['right', c + 1, r], ['up', c, r - 1], ['down', c, r + 1]]
      .filter(([, cc, rr]) => cc >= 0 && cc < N && rr >= 0 && rr < N)
      .sort((a, b) => danger(a[1], a[2]) - danger(b[1], b[2]));
    if (danger(moves[0][1], moves[0][2]) < danger(c, r)) h[moves[0][0]]();
  });
  assert.ok(score > idle + 5, `bot ${score} vs immobile ${idle}`);
});
