// Salon de jeux de société (repris du server.js de PartyZone), sans réseau : c'est le navigateur
// de l'hôte qui le fait tourner, party.js s'occupe de l'acheminer (PeerJS).
// Erreurs : throw Error('cléDeTraduction'), avec e.params éventuel.
// Contrat d'un jeu : voir l'en-tête de games/tictactoe.js.
export const MAX_PLAYERS = 12;

const fail = (key, params) => {
  throw Object.assign(new Error(key), { params });
};

// newId : fabrique d'identifiants. Chaque joueur a un id secret (gardé par son navigateur pour
// revenir dans le salon) et un id public, pub (montré aux autres, utilisé par les jeux en direct).
export function createRoom(code, newId = () => crypto.randomUUID()) {
  return { code, players: [], gameId: null, state: null, version: 0, history: [], newId };
}

export function addPlayer(room, name, bot = false) {
  const p = { id: room.newId(), pub: room.newId().slice(0, 8), name: String(name || 'Joueur').slice(0, 20), bot, online: !bot };
  room.players.push(p);
  return p;
}

// Ce que voit un joueur : l'état masqué par view() pour les jeux à information cachée.
export function publicRoom(room, games, playerId) {
  const idx = room.players.findIndex((p) => p.id === playerId);
  const g = room.gameId && games[room.gameId];
  return {
    code: room.code,
    isHost: idx === 0,
    me: idx,
    version: room.version,
    players: room.players.map((p) => ({ pub: p.pub, name: p.name, online: p.online, bot: p.bot })),
    gameId: room.gameId,
    state: room.state && (g.view ? g.view(room.state, idx) : room.state),
    history: room.history,
  };
}

// Joue un coup et l'ajoute à l'historique. describe() optionnel : ne décrit que l'info publique.
function applyMove(room, games, p, mv) {
  const g = games[room.gameId], before = room.state;
  room.state = g.move(before, p, mv);
  let d = { k: 'h_move' };
  try {
    if (g.describe) d = g.describe(before, p, mv, room.state);
  } catch (e) {
    console.error('describe :', e.message);
  }
  for (const e of [d].flat().filter(Boolean)) room.history.push({ p, ...e });
  room.history.splice(0, room.history.length - 400); // shortcut: historique limité aux 400 dernières actions
}

// Action d'un joueur (playerId) sur le salon. Renvoie le joueur créé pour 'join'.
// Après chaque action réussie, l'appelant diffuse le salon (version déjà incrémentée ici).
export function act(room, games, playerId, action, body = {}) {
  if (action === 'join') {
    if (room.state) fail('alreadyStarted');
    if (room.players.length >= MAX_PLAYERS) fail('roomFull');
    const p = addPlayer(room, body.name);
    room.version++;
    return p;
  }
  const idx = room.players.findIndex((p) => p.id === playerId);
  if (idx < 0) fail('unknownPlayer');
  const hostOnly = () => idx !== 0 && fail('hostOnly');

  if (action === 'addBot' || action === 'kick') {
    hostOnly();
    if (room.state) fail('alreadyStarted');
    if (action === 'addBot') {
      if (room.players.length >= MAX_PLAYERS) fail('roomFull');
      addPlayer(room, body.name, true);
    } else {
      const i = body.index;
      if (!Number.isInteger(i) || i < 1 || i >= room.players.length) fail('unknownPlayer');
      room.players.splice(i, 1);
    }
  } else if (action === 'start') {
    hostOnly();
    const g = games[body.gameId];
    if (!g) fail('unknownGame');
    const n = room.players.length;
    if (n < g.meta.minPlayers || n > g.meta.maxPlayers) fail('playerCount', { min: g.meta.minPlayers, max: g.meta.maxPlayers });
    if (!g.bot && room.players.some((p) => p.bot)) fail('noBotSupport');
    room.state = g.setup(n, body.options ?? {});
    room.gameId = g.meta.id;
    room.history = [{ p: null, k: 'h_start' }];
  } else if (action === 'lobby') {
    hostOnly();
    room.gameId = null;
    room.state = null;
  } else if (action === 'move') {
    if (!room.state) fail('noGame');
    if (room.state.winner != null) fail('gameOver');
    applyMove(room, games, idx, body.move);
  } else fail('notFound');
  room.version++;
}

// Bots (fantômes) : le prochain coup d'un fantôme attendu, ou null.
export function botTurn(room, games) {
  const st = room.state, g = games[room.gameId];
  if (!st || st.winner != null) return null;
  // waitingFor() optionnel : joueurs attendus en même temps ; sinon celui dont c'est le tour.
  const p = (g.waitingFor ? g.waitingFor(st) : [st.turn]).find((i) => room.players[i]?.bot);
  return p == null ? null : p;
}

// Fait jouer le fantôme p ; false s'il est bloqué (coup illégal).
export function playBot(room, games, p) {
  const g = games[room.gameId];
  try {
    applyMove(room, games, p, g.bot(g.view ? g.view(room.state, p) : room.state, p));
  } catch (e) {
    console.error('Fantôme bloqué :', e.message);
    return false;
  }
  room.version++;
  return true;
}
