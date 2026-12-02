import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as d from '../../src/party/games/dessin.js';
import * as q from '../../src/party/games/quiz.js';

const late = (s) => ({ ...s, deadline: Date.now() - 1000 }); // échéance dépassée

test('dessin : mot caché, devinette sans accents ni majuscules, points, tours', () => {
  let s = d.move(d.setup(3, { rounds: '1' }), 0, { pick: 0 });
  assert.equal(d.view(s, 1).choices, null, 'les choix ne sont montrés qu\'au dessinateur');
  assert.match(d.view(s, 1).word, /^[_\s-]+$/);
  assert.throws(() => d.move(s, 1, { stroke: { c: 0, w: 0, pts: [1, 1, 2, 2] } }), /badMove/, 'seul le dessinateur dessine');
  s = d.move(s, 1, { guess: s.word.toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '') });
  assert.deepEqual(s.scores, [30, 100, 0]);
  assert.equal(d.view(s, 1).word, s.word, 'qui a trouvé voit le mot');
  assert.throws(() => d.move(s, 0, { timeout: true }), /badMove/, 'pas de fin avant l\'échéance');
  s = d.move(late(s), 0, { timeout: true }); // fin du dessin
  s = d.move(late(s), 0, { timeout: true }); // dessin suivant
  assert.equal(s.drawer, 1);
  for (let i = 0; i < 6; i++) s = d.move(late(s), 0, { timeout: true });
  assert.equal(s.winner, 1);
});

test('quiz : bonne réponse rapide = plus de points, la réponse des autres reste cachée', () => {
  let s = q.setup(2, { count: '10' });
  const good = s.perm.indexOf(0), bad = (good + 1) % 4;
  s = q.move(s, 0, { answer: good });
  assert.equal(q.view(s, 1).answers[0].k, -1);
  s = q.move(s, 1, { answer: bad });
  assert.equal(s.phase, 'reveal');
  assert.ok(s.gained[0] > 140 && s.gained[1] === 0, `points : ${s.gained}`);
  assert.throws(() => q.move(s, 1, { next: true }), /badMove/, 'seul l\'hôte passe à la suite');
  s = q.move(s, 0, { next: true });
  assert.equal(s.i, 1);
});
