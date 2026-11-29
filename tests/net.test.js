import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomCode, cleanCode, interpolate } from '../src/core/netutil.js';

test('réseau : codes de partie lisibles et validés', () => {
  for (let i = 0; i < 200; i++) {
    const code = randomCode();
    assert.match(code, /^[A-HJ-NP-Z2-9]{4}$/);
    assert.equal(cleanCode(code.toLowerCase()), code);
  }
  assert.equal(cleanCode(' ab cd '), 'ABCD');
  assert.equal(cleanCode('AB0D'), null); // 0 exclu (confusion avec O)
  assert.equal(cleanCode('ABC'), null);
});

test('réseau : interpolation entre deux instantanés', () => {
  const snaps = [
    { time: 0, pos: [0, 0] },
    { time: 100, pos: [10, 20] },
    { time: 200, pos: [30, 20] },
  ];
  const get = (s) => s.pos;
  assert.deepEqual(interpolate(snaps, 50, get), [5, 10]);
  assert.deepEqual(interpolate(snaps, 150, get), [20, 20]);
  assert.deepEqual(interpolate(snaps, 999, get), [30, 20]); // trop récent : dernier état
  assert.equal(interpolate([], 50, get), undefined);
});
