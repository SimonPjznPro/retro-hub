// Tests de la logique pure du core : `npm test` (node:test, aucune dépendance).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { consume, STEP } from '../src/core/loop.js';
import { swipeDir } from '../src/core/input.js';

test('boucle : pas fixes et reste conservé', () => {
  let n = 0;
  const acc = consume(0, 40, () => n++);
  assert.equal(n, 2);
  assert.ok(Math.abs(acc - (40 - 2 * STEP)) < 1e-9);
});

test('boucle : un gros trou (onglet en arrière-plan) est plafonné à 250 ms', () => {
  let n = 0;
  consume(0, 10_000, () => n++);
  assert.equal(n, 15);
});

test('boucle : un stop() pendant un update coupe les mises à jour suivantes', () => {
  let n = 0, running = true;
  consume(0, 100, () => { n++; running = false; }, () => running);
  assert.equal(n, 1);
});

test('swipe : direction dominante, rien sous le seuil', () => {
  assert.equal(swipeDir(30, 5), 'right');
  assert.equal(swipeDir(-30, 10), 'left');
  assert.equal(swipeDir(4, 40), 'down');
  assert.equal(swipeDir(-10, -25), 'up');
  assert.equal(swipeDir(10, 10), null);
});

test('stockage : records, réglages, et survie sans localStorage', async () => {
  const mem = new Map();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) },
  });
  const store = await import('../src/core/store.js');
  assert.deepEqual(store.submitScore('x', 5), { best: 5, isRecord: true });
  assert.deepEqual(store.submitScore('x', 3), { best: 5, isRecord: false });
  assert.equal(store.getSetting('sound'), true);
  store.setSetting('sound', false);
  assert.equal(store.getSetting('sound'), false);
  assert.equal(store.getSetting('vibration'), true);

  // Stockage cassé (ex. Safari privé ancien, quota plein) : pas d'exception.
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem() { throw new Error('nope'); }, setItem() { throw new Error('nope'); } },
  });
  assert.equal(store.getBest('x'), 0);
  assert.doesNotThrow(() => store.submitScore('x', 9));
});
