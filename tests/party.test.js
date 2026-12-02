import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRoom, addPlayer, publicRoom, act, botTurn, playBot } from '../src/party/room.js';
import * as tictactoe from '../src/party/games/tictactoe.js';
import * as connect4 from '../src/party/games/connect4.js';

const games = { tictactoe, connect4 };
const err = (fn) => assert.throws(fn, (e) => (err.last = e, true)) ?? err.last.message;

test('Salon : rejoindre, lancer, jouer à tour de rôle, gagner', () => {
  const room = createRoom('ABCD');
  const host = addPlayer(room, 'Hôte');
  const guest = act(room, games, null, 'join', { name: 'Invité' });
  assert.equal(err(() => act(room, games, guest.id, 'start', { gameId: 'tictactoe' })), 'hostOnly');
  act(room, games, host.id, 'start', { gameId: 'tictactoe' });
  assert.equal(err(() => act(room, games, null, 'join', { name: 'Tard' })), 'alreadyStarted');
  assert.equal(err(() => act(room, games, guest.id, 'move', { move: 0 })), 'notYourTurn');
  for (const [p, cell] of [[host, 0], [guest, 3], [host, 1], [guest, 4], [host, 2]]) act(room, games, p.id, 'move', { move: cell });
  const view = publicRoom(room, games, guest.id);
  assert.equal(view.state.winner, 0);
  assert.equal(view.me, 1);
  assert.equal(view.isHost, false);
  assert.ok(!JSON.stringify(view).includes(host.id), 'les identifiants secrets ne sortent jamais');
  assert.equal(err(() => act(room, games, guest.id, 'move', { move: 5 })), 'gameOver');
  act(room, games, host.id, 'lobby');
  assert.equal(room.state, null);
});

test('Salon : nombre de joueurs, retrait, joueur inconnu', () => {
  const room = createRoom('ABCD');
  const host = addPlayer(room, 'Hôte');
  assert.deepEqual([err(() => act(room, games, host.id, 'start', { gameId: 'connect4' })), err.last.params], ['playerCount', { min: 2, max: 2 }]);
  const g = act(room, games, null, 'join', { name: 'X' });
  act(room, games, host.id, 'kick', { index: 1 });
  assert.equal(err(() => act(room, games, g.id, 'move', { move: 0 })), 'unknownPlayer');
  assert.equal(room.players.length, 1);
});

test('Salon : une partie de morpion entre deux fantômes va au bout', () => {
  const room = createRoom('ABCD');
  const host = addPlayer(room, 'Hôte');
  act(room, games, host.id, 'addBot', { name: 'F1' });
  act(room, games, host.id, 'start', { gameId: 'tictactoe' });
  room.players[0].bot = true; // l'hôte laisse jouer un fantôme à sa place
  let n = 0;
  for (let p; (p = botTurn(room, games)) != null && n < 50; n++) assert.ok(playBot(room, games, p));
  assert.notEqual(room.state.winner, null);
});
