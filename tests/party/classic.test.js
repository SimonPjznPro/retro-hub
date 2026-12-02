import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as P from '../../src/party/games/president.js';
import * as L from '../../src/party/games/menteur.js';
import * as H from '../../src/party/games/huit.js';

const pres = (hands, extra = {}) => ({ ...P.setup(hands.length), hands, turn: 0, out: [], pile: null, passed: [], ...extra });

test('Président : coups légaux, pli, 2 qui ferme', () => {
  let s = pres([['5S', '5H', '9C'], ['7S', '7H', 'KD'], ['3C', '4D', 'AH']]);
  assert.throws(() => P.move(s, 0, 'pass'), /mustPlay/);
  assert.throws(() => P.move(s, 0, { play: ['5S', '9C'] }), /badCards/);
  s = P.move(s, 0, { play: ['5S', '5H'] });
  assert.throws(() => P.move(s, 1, { play: ['KD'] }), /badCards/);   // même nombre de cartes
  s = P.move(s, 1, { play: ['7S', '7H'] });
  s = P.move(P.move(s, 2, 'pass'), 0, 'pass');
  assert.deepEqual([s.pile, s.turn], [null, 1]);                       // tout le monde a passé : le pli revient à 1
  s = P.move(pres([['2S', '4C'], ['3D', '5C'], ['6H', '9C']]), 0, { play: ['2S'] });
  assert.deepEqual([s.pile, s.turn], [null, 0]);                       // le 2 ferme le pli
});

test('Président : fin de manche, points, échange, victoire', () => {
  let s = pres([['9S'], ['3C', '4C'], ['5D', '6D']], { rounds: 2 });
  s = P.move(s, 0, { play: ['9S'] });                                  // 0 a fini
  s = P.move(P.move(s, 1, 'pass'), 2, 'pass');
  s = P.move(s, 1, { play: ['3C'] });
  s = P.move(s, 2, { play: ['5D'] });
  s = P.move(s, 1, 'pass');                                            // le pli revient à 2
  s = P.move(s, 2, { play: ['6D'] });                                  // 2 a fini : 1 est le Trou du cul
  assert.deepEqual([s.points, s.round, s.turn], [[2, 0, 1], 2, 1]);
  const [give] = s.swaps;
  assert.equal(give.p, 1);
  assert.ok(give.out.every(c => s.hands[0].includes(c)));             // le Président a reçu les 2 meilleures
  assert.equal(P.view(s, 2).swaps.length, 0);                          // échange secret pour le Neutre
});

test('Menteur : accusation, ramassage, victoire', () => {
  let s = { ...L.setup(3), hands: [['5S', '9H'], ['5D'], ['KC', 'KD']] };
  assert.throws(() => L.move(s, 0, { play: ['5S'] }), /badRank/);
  s = L.move(s, 0, { play: ['9H'], rank: '5' });                        // mensonge
  assert.deepEqual(L.view(s, 1).last.cards, [0]);
  s = L.move(s, 1, 'call');
  assert.deepEqual([s.hands[0].length, s.reveal.lie, s.turn], [2, true, 1]);
  s = L.move(s, 1, { play: ['5D'], rank: '5' });                        // vérité, et main vide
  s = L.move(s, 2, 'call');
  assert.equal(s.winner, 1);
  s = L.move({ ...L.setup(2), hands: [['4S'], ['7C']] }, 0, { play: ['4S'], rank: '4' });
  assert.equal(L.move(s, 1, 'accept').winner, 0);
  // Carré : celui qui ramasse les 4 Rois les retire du jeu.
  s = { ...L.setup(2), winner: null, turn: 0, hands: [['3C'], ['KS', 'KH', 'KD', '5D']], pile: ['2H', 'KC'], rank: '5', last: { p: 1, cards: ['KC'] } };
  s = L.move(s, 0, 'call');                                            // 1 a menti : il ramasse et complète le carré de Rois
  assert.deepEqual([s.hands[1], s.fours], [['2H', '5D'], [{ p: 1, ranks: ['K'] }]]);
  assert.ok(L.setup(4).hands.every(h => ![...'A23456789TJQK'].some(r => h.filter(c => c[0] === r).length === 4)));
});

const huit = (hands, top, extra = {}) => ({ ...H.setup(hands.length), hands, discard: [top], suit: top[1], ...extra });

test('8 américain : couleur/valeur, 8, Dames cumulées, valet, as', () => {
  let s = huit([['5H', '9S', '8C', 'QH'], ['QS', '3D'], ['4C', '6C']], '5S');
  assert.throws(() => H.move(s, 0, { play: 'QH' }), /notPlayable/);
  assert.throws(() => H.move(s, 0, { play: '8C' }), /badSuit/);
  const e = H.move(s, 0, { play: '8C', suit: 'D' });
  assert.deepEqual([e.suit, e.turn], ['D', 1]);
  s = H.move(huit([['QH', '4D'], ['QS', '3D'], ['4C', '6C']], '5H'), 0, { play: 'QH' });
  s = H.move(s, 1, { play: 'QS' });                                    // contre avec une Dame
  s = H.move(s, 2, 'draw');
  assert.deepEqual([s.hands[2].length, s.pending, s.turn], [6, 0, 0]);
  assert.equal(H.move(huit([['JH', '4D'], ['3H'], ['4C']], '5H'), 0, { play: 'JH' }).turn, 2);
  assert.equal(H.move(huit([['AH', '4D'], ['3H'], ['4C']], '5H'), 0, { play: 'AH' }).turn, 2); // sens inversé
  assert.equal(H.move(huit([['AH', '4D'], ['3H']], '5H'), 0, { play: 'AH' }).turn, 0);           // à 2 : rejoue
  assert.equal(H.move(huit([['9H'], ['3D']], '5H'), 0, { play: '9H' }).winner, 0);
});
