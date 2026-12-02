import { Peer } from 'peerjs';
import { randomCode } from './netutil.js';

// Réseau P2P générique (WebRTC via PeerJS), en étoile autour d'un hôte qui fait autorité :
// les clients ne parlent qu'à l'hôte, l'hôte parle à tout le monde.
//
// Une partie = un code court de 4 caractères. L'hôte s'enregistre sur le serveur public
// PeerJS sous l'identifiant "retrohub-<CODE>" ; les clients s'y connectent directement.
// Le serveur ne sert qu'à la mise en relation : les données passent ensuite en direct.
//
// room = {
//   code, id, isHost, hostId,
//   peers()               -> ids connectés (chez un client : seulement l'hôte)
//   send(data, to?)       -> à tous (ou à un id précis)
//   on(type, fn, signal?) -> 'join' (id), 'leave' (id), 'message' ({ from, data }), 'close' (raison)
//   close()
// }

const PREFIX = 'retrohub-';
const JOIN_TIMEOUT = 10000;

// Serveurs pour relier deux appareils : STUN (connexion directe) puis relais TURN Metered
// (réseaux mobiles, NAT stricts). Les relais publics de PeerJS n'existent plus.
// L'identifiant est forcément visible dans l'appli (WebRTC) : au pire, quelqu'un use le quota gratuit.
const TURN_USER = '8ef94e17022dc561bebfea01', TURN_PASS = 'ZbBbMBO15mJ5nd9M';
const turn = (urls) => ({ urls, username: TURN_USER, credential: TURN_PASS });
const PEER_OPTIONS = {
  debug: 0,
  config: {
    iceServers: [
      { urls: ['stun:stun.relay.metered.ca:80', 'stun:stun.l.google.com:19302'] },
      turn('turn:global.relay.metered.ca:80'),
      turn('turn:global.relay.metered.ca:80?transport=tcp'),
      turn('turn:global.relay.metered.ca:443'),
      turn('turns:global.relay.metered.ca:443?transport=tcp'),
    ],
  },
};

// Messages d'erreur PeerJS -> phrases compréhensibles.
function explain(err) {
  const map = {
    'peer-unavailable': 'Partie introuvable : vérifie le code.',
    'browser-incompatible': 'Ce navigateur ne gère pas le jeu en réseau.',
    network: 'Pas de connexion au serveur de mise en relation.',
    'server-error': 'Serveur de mise en relation indisponible.',
    'socket-error': 'Serveur de mise en relation indisponible.',
    timeout: 'Pas de réponse du serveur de mise en relation.',
    // Hôte trouvé, mais la liaison directe échoue (réseaux différents, 4G…) et il n'y a pas de relais.
    p2p: "Partie trouvée, mais impossible de relier les deux appareils. Mettez-les sur le même Wi-Fi.",
  };
  return new Error(map[err?.type] ?? err?.message ?? 'Erreur réseau');
}

function makeRoom(peer, { code, isHost, hostId }) {
  const bus = new EventTarget();
  const conns = new Map(); // id -> DataConnection ouverte
  let closed = false;
  const emit = (type, detail) => bus.dispatchEvent(new CustomEvent(type, { detail }));

  const room = {
    code, isHost, hostId,
    id: peer.id,
    peers: () => [...conns.keys()],
    send(data, to) {
      for (const [id, conn] of conns) if (!to || id === to) conn.send(data);
    },
    on: (type, fn, signal) => bus.addEventListener(type, (e) => fn(e.detail), { signal }),
    close(reason = 'Partie fermée') {
      if (closed) return;
      closed = true;
      peer.destroy();
      emit('close', reason);
    },
  };

  // Branche une connexion : elle n'est utilisable qu'une fois ouverte.
  function attach(conn) {
    conn.on('open', () => {
      conns.set(conn.peer, conn);
      emit('join', conn.peer);
    });
    conn.on('data', (data) => emit('message', { from: conn.peer, data }));
    const drop = () => {
      if (!conns.delete(conn.peer)) return;
      emit('leave', conn.peer);
      if (!isHost) room.close("L'hôte a quitté la partie"); // un client sans hôte n'a plus rien à faire
    };
    conn.on('close', drop);
    conn.on('error', drop);
  }

  // Perte du serveur de mise en relation : les connexions directes restent, on se réenregistre.
  peer.on('disconnected', () => !closed && peer.reconnect());
  return { room, attach };
}

// Crée une partie. Réessaie avec un autre code si celui tiré au sort est déjà pris.
// fixed : reprendre ce code (hôte qui recharge sa page) ; le serveur peut mettre quelques
// secondes à libérer l'ancien identifiant, on réessaie donc le même code un moment.
export function hostRoom({ maxPlayers = 6, code: fixed } = {}) {
  return new Promise((resolve, reject) => {
    const attempt = (n) => {
      const code = fixed ?? randomCode();
      const peer = new Peer(PREFIX + code, PEER_OPTIONS);
      peer.on('open', (id) => {
        const { room, attach } = makeRoom(peer, { code, isHost: true, hostId: id });
        peer.on('connection', (conn) => {
          if (room.peers().length >= maxPlayers - 1) {
            conn.on('open', () => {
              conn.send({ t: 'full' }); // le client affiche "partie complète"
              setTimeout(() => conn.close(), 300);
            });
            return;
          }
          attach(conn);
        });
        resolve(room);
      });
      peer.on('error', (err) => {
        if (err.type === 'unavailable-id' && n < (fixed ? 8 : 3)) {
          peer.destroy();
          setTimeout(() => attempt(n + 1), fixed ? 2000 : 0);
        } else reject(explain(err));
      });
    };
    attempt(0);
  });
}

// Rejoint une partie existante.
export function joinRoom(code) {
  return new Promise((resolve, reject) => {
    const peer = new Peer(PEER_OPTIONS);
    const fail = (err) => {
      clearTimeout(timer);
      peer.destroy();
      reject(explain(err));
    };
    let timer = setTimeout(() => fail({ type: 'timeout' }), JOIN_TIMEOUT);
    peer.on('error', fail);
    peer.on('open', () => {
      clearTimeout(timer);
      timer = setTimeout(() => fail({ type: 'p2p' }), JOIN_TIMEOUT);
      const hostId = PREFIX + code;
      const { room, attach } = makeRoom(peer, { code, isHost: false, hostId });
      const conn = peer.connect(hostId, { reliable: true });
      attach(conn);
      conn.on('open', () => {
        clearTimeout(timer);
        peer.off('error', fail);
        peer.on('error', () => room.close('Connexion perdue'));
        resolve(room);
      });
    });
  });
}
