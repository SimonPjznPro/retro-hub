import { hostRoom, joinRoom } from '../core/net.js';
import { load, save } from '../core/store.js';
import { runGame } from '../core/index.js';
import { createRoom, addPlayer, publicRoom, act, botTurn, playBot, MAX_PLAYERS } from './room.js';
import { games, t } from './registry.js';

// Salon multijoueur (repris de PartyZone), ouvert pendant toute la visite : on navigue dans le hub
// sans le quitter. Pas de serveur : le navigateur de l'hôte fait tourner le salon (room.js) et
// le diffuse aux autres par PeerJS (core/net.js).
//   client -> hôte : { t: 'pz', a: action, b: corps }   (a = 'hello' pour entrer / revenir)
//   hôte -> client : { t: 'pz-room', room } | { t: 'pz-me', playerId } | { t: 'pz-err', error, params } | { t: 'pz-kicked' }
//   hôte -> tout arrivant : { t: 'salon' } (formulaire « Rejoindre » de l'ancien salon : redirige ici)
//   autres messages : ceux d'un jeu en direct (live, ex. Doodle Brigade), relayés à ce jeu
// Recharger la page garde sa place : chaque joueur garde son identifiant secret (localStorage),
// et l'hôte sauvegarde tout le salon pour le reprendre sous le même code.
const BOT_DELAY = 1100; // laisse le temps de voir le coup précédent
const RESUME_MS = 3 * 3600e3; // au-delà, une ancienne session n'est plus reprise au lancement

// État lu par l'affichage : room (vue publique du salon), busy (texte d'attente), error, liveLeft.
export const salon = { room: null, busy: '', error: '', liveLeft: false };

const listeners = new Set();
export const onSalon = (fn) => (listeners.add(fn), () => listeners.delete(fn));
const notify = () => listeners.forEach((fn) => fn(salon));

let net = null, host = null, botTimer = 0, retry = 0, gen = 0; // gen : invalide les connexions d'un salon quitté
let session = load('party', null); // { code, playerId, host?, room? (sauvegarde de l'hôte), at }
const remember = (s) => save('party', (session = s && { ...s, at: Date.now() }));
export const myName = () => load('name', '') || 'Joueur';

function setError(key, params) {
  const msg = key ? t(key, params) : '';
  if (msg !== salon.error) (salon.error = msg), notify(); // pas de rafraîchissement pour rien
}
const setBusy = (text) => ((salon.busy = text ?? ''), notify());

// ----- Hôte : le salon tourne ici -----
const pubOf = (pid) => host.state.players.find((p) => p.id === pid)?.pub;

function publish() {
  const st = host.state;
  remember({ code: st.code, playerId: host.me, host: true, room: { ...st, newId: undefined } });
  for (const [peerId, pid] of host.peers) net.send({ t: 'pz-room', room: publicRoom(st, games, pid) }, peerId);
  update(publicRoom(st, games, host.me));
  // Fantômes : jouent seuls après un petit délai
  clearTimeout(botTimer);
  const p = botTurn(st, games);
  if (p != null) botTimer = setTimeout(() => playBot(st, games, p) && publish(), BOT_DELAY);
}

function setOnline(pid, on) {
  const p = host.state.players.find((q) => q.id === pid);
  if (p) p.online = on;
}

// Une action de l'hôte ou d'un client ; erreurs renvoyées à celui qui l'a faite.
function hostAct(pid, a, b, peerId) {
  try {
    const before = host.state.players.map((p) => p.id);
    act(host.state, games, pid, a, b);
    // Joueur retiré : on prévient son navigateur
    for (const [peer, id] of host.peers) {
      if (before.includes(id) && !host.state.players.some((p) => p.id === id)) {
        net.send({ t: 'pz-kicked' }, peer);
        host.peers.delete(peer);
      }
    }
    publish();
  } catch (e) {
    if (peerId) net.send({ t: 'pz-err', error: e.message, params: e.params }, peerId);
    else setError(e.message, e.params);
  }
}

async function startHost(saved) {
  const my = ++gen;
  setBusy(t('creating'));
  let r;
  try {
    r = await hostRoom({ maxPlayers: MAX_PLAYERS, code: saved?.code });
  } catch (err) {
    if (my !== gen) return;
    setBusy();
    return setError(err.message);
  }
  if (my !== gen) return r.close();
  net = r;
  const state = saved ? Object.assign(createRoom(saved.code), saved.room) : createRoom(net.code);
  host = { state, me: saved?.playerId, peers: new Map() };
  if (!saved) host.me = addPlayer(state, myName()).id;
  for (const p of state.players) p.online = p.bot || p.id === host.me; // les autres doivent revenir
  net.on('join', (peerId) => net.send({ t: 'salon' }, peerId));
  net.on('leave', (peerId) => {
    const pid = host.peers.get(peerId);
    host.peers.delete(peerId);
    if (!pid) return;
    liveEmit?.('leave', pubOf(pid));
    setOnline(pid, false);
    publish();
  });
  net.on('message', ({ from, data }) => {
    if (data?.t === 'hello') return net.send({ t: 'salon' }, from);
    if (data?.t !== 'pz') {
      const pid = host.peers.get(from);
      return pid && liveEmit?.('message', { from: pubOf(pid), data });
    }
    if (typeof data.a !== 'string') return;
    const b = data.b && typeof data.b === 'object' ? data.b : {};
    if (data.a === 'hello') {
      // Retour d'un joueur connu (page rechargée), sinon nouvel arrivant
      let pid = state.players.some((p) => p.id === b.playerId && !p.bot) ? b.playerId : null;
      if (!pid) {
        try {
          pid = act(state, games, null, 'join', { name: b.name }).id;
        } catch (e) {
          return net.send({ t: 'pz-err', error: e.message, params: e.params }, from);
        }
      }
      host.peers.set(from, pid);
      setOnline(pid, true);
      net.send({ t: 'pz-me', playerId: pid }, from);
      return publish();
    }
    const pid = host.peers.get(from);
    if (pid) hostAct(pid, data.a, b, from);
  });
  setBusy();
  publish();
}

// ----- Client : envoie ses actions, affiche ce que l'hôte renvoie -----
async function startClient(c, my = ++gen) {
  setBusy(t(retry ? 'reconnecting' : 'connecting', { code: c }));
  let r;
  try {
    r = await joinRoom(c);
  } catch (err) {
    if (my !== gen) return;
    // L'hôte recharge peut-être sa page : on réessaie environ une minute
    if (retry && retry++ < 20) return setTimeout(() => my === gen && startClient(c, my), 3000);
    retry = 0;
    setBusy();
    if (!salon.room) remember(null);
    update(null);
    return setError(err.message);
  }
  if (my !== gen) return r.close();
  net = r;
  setError();
  net.on('message', ({ data }) => {
    if (data?.t === 'pz-room') {
      retry = 0;
      setBusy();
      update(data.room);
    } else if (data?.t === 'pz-me') remember({ code: c, playerId: data.playerId });
    else if (data?.t === 'pz-err') setError(data.error, data.params);
    else if (data?.t === 'pz-kicked') {
      leave();
      setError('kicked');
    } else liveEmit?.('message', { from: salon.room?.players[0]?.pub, data });
  });
  net.on('close', () => {
    if (my !== gen) return;
    stopLive(); // relancé quand l'hôte renverra le salon
    retry++;
    startClient(c, my);
  });
  const mine = session?.code === c && !session.host ? session.playerId : undefined;
  net.send({ t: 'pz', a: 'hello', b: { playerId: mine, name: myName() } });
}

// ----- Jeu en direct (Doodle Brigade) : plein écran chez chacun, le jeu gère lui-même le réseau -----
// Il reçoit une « room » comme celle de core/net.js, mais dont les ids sont les ids publics du salon :
// un joueur qui recharge sa page garde donc le même id dans le jeu.
let live = null, liveEmit = null;
function startLive() {
  const room = salon.room;
  if (live || salon.liveLeft) return;
  const bus = new EventTarget();
  liveEmit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));
  const liveRoom = {
    id: room.players[room.me]?.pub,
    isHost: !!host,
    hostId: room.players[0].pub,
    names: new Map(room.players.map((p) => [p.pub, p.name])),
    bots: host ? room.players.filter((p) => p.bot).map((p) => [p.pub, p.name]) : [],
    peers: () => [], // les clients se signalent eux-mêmes en lançant le jeu
    send(data, to) {
      if (!host) return net.send(data);
      for (const [peer, pid] of host.peers) if (!to || pubOf(pid) === to) net.send(data, peer);
    },
    on: (type, fn, signal) => bus.addEventListener(type, (e) => fn(e.detail), { signal }),
    close() {},
  };
  // « Menu » : l'hôte arrête la partie pour tous ; un invité revient au hub (et peut y retourner).
  live = runGame(games[room.gameId].live, () => {
    if (host) return request('lobby');
    salon.liveLeft = true;
    stopLive();
    notify();
  }, liveRoom);
}
function stopLive() {
  live?.quit();
  live = liveEmit = null;
}

// Nouvelle vue du salon : lance ou arrête le jeu en direct, puis prévient l'affichage.
function update(room) {
  salon.room = room;
  if (!room?.state?.live) (stopLive(), (salon.liveLeft = false));
  else startLive();
  notify();
}

// ----- Actions (appelées par le panneau, la table et le hub) -----
export function request(a, b = {}) {
  setError();
  if (host) hostAct(host.me, a, b);
  else net?.send({ t: 'pz', a, b });
}
export const createSalon = () => (leave(), setError(), startHost(null));
export const joinSalon = (code) => (leave(), setError(), startClient(code));
export function backToLive() {
  salon.liveLeft = false;
  startLive();
  notify();
}
export function leave() {
  gen++;
  clearTimeout(botTimer);
  stopLive();
  net?.close();
  net = host = null;
  retry = 0;
  remember(null);
  salon.busy = '';
  update(null);
}

// Au lancement : reprend le salon de la dernière visite (page rechargée), s'il est récent.
// code : lien d'invitation (#/salon/CODE) ; on y entre (ou l'hôte reprend son salon).
export function resume(code) {
  const fresh = session && Date.now() - (session.at ?? 0) < RESUME_MS;
  if (code && session?.host && session.code === code) return startHost(session);
  if (code) return session?.code === code ? startClient(code) : joinSalon(code);
  if (!fresh) return remember(null);
  if (session.host) startHost(session);
  else startClient(session.code);
}
