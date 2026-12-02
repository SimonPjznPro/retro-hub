import './lobby.css';
import qrcode from 'qrcode-generator';
import { hostRoom, joinRoom } from '../core/net.js';
import { cleanCode } from '../core/netutil.js';
import { runGame } from '../core/index.js';
import { load, save } from '../core/store.js';
import { games } from '../games.js';

// Salon multijoueur, avant le lancement d'un jeu multi.
//  - hôte  : { game } -> crée la partie, affiche code + QR code, liste des joueurs, bouton Lancer.
//  - client: { code } -> rejoint (sans code : formulaire), attend que l'hôte lance.
// Protocole du salon (messages { t, ... }) :
//   client -> hôte : hello { name }        (aussi pour changer de nom)
//   hôte -> tous   : lobby { game, players: [[id, name], ...] }, start { game }
//   hôte -> client : full (partie complète)
// room.names (Map id -> nom) reste à jour pendant la partie : les jeux s'en servent.
export function openLobby(root, { game, code }, onQuit) {
  let room = null, running = null, closed = false;
  let name = load('name', null) ?? `Joueur ${10 + Math.floor(Math.random() * 90)}`;

  root.innerHTML = `
    <div class="lobby">
      <h1></h1>
      <label class="lobby-name">Ton nom <input maxlength="12" autocomplete="off"></label>
      <div class="lobby-body"></div>
      <ul class="lobby-players"></ul>
      <div class="lobby-actions"></div>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const input = $('.lobby-name input');
  input.value = name;

  const setTitle = (g) => ($('h1').textContent = g ? `${g.title} · multi` : 'Rejoindre une partie');
  const setBody = (html) => ($('.lobby-body').innerHTML = html);
  function setActions(buttons) {
    $('.lobby-actions').replaceChildren(...buttons.map(([label, fn, primary]) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.onclick = fn;
      if (primary) b.className = 'primary';
      return b;
    }));
  }
  function showPlayers() {
    $('.lobby-players').replaceChildren(...[...(room?.names ?? [])].map(([id, n]) => {
      const li = document.createElement('li');
      li.textContent = n + (id === room.hostId ? ' (hôte)' : '') + (id === room.id ? ' · toi' : '');
      return li;
    }));
  }
  function fail(err, retry) {
    setBody(`<p class="lobby-error"></p>`);
    $('.lobby-error').textContent = err.message;
    setActions([retry && ['Réessayer', retry, true], ['Retour', onQuit]].filter(Boolean));
  }

  // Partie réseau fermée (hôte parti, connexion perdue…) : retour au hub avec un message.
  function watch(r) {
    room = r;
    room.on('close', (reason) => {
      if (closed) return;
      alert(reason);
      onQuit();
    });
  }

  function start(g) {
    if (running) return;
    root.replaceChildren();
    running = runGame(g, onQuit, room);
  }

  // Changement de nom : l'hôte met à jour sa liste, un client prévient l'hôte.
  input.oninput = () => {
    name = input.value.trim() || 'Sans nom';
    save('name', name);
    if (!room) return;
    if (room.isHost) {
      room.names.set(room.id, name);
      broadcastLobby();
    } else room.send({ t: 'hello', name });
  };

  // ----- Hôte -----
  const broadcastLobby = () => {
    room.send({ t: 'lobby', game: game.id, players: [...room.names] });
    showPlayers();
  };

  async function host() {
    setTitle(game);
    setBody('<p>Création de la partie…</p>');
    setActions([['Annuler', onQuit]]);
    try {
      watch(await hostRoom());
    } catch (err) {
      return fail(err, host);
    }
    if (closed) return room.close();
    room.names = new Map([[room.id, name]]);
    room.on('message', ({ from, data }) => {
      if (data?.t !== 'hello') return;
      room.names.set(from, String(data.name).slice(0, 12));
      broadcastLobby();
      if (running) room.send({ t: 'start', game: game.id }, from); // arrivée en cours de partie
    });
    room.on('leave', (id) => {
      room.names.delete(id);
      broadcastLobby();
    });
    const url = `${location.origin}${location.pathname}#/rejoindre/${room.code}`;
    const qr = qrcode(0, 'M');
    qr.addData(url);
    qr.make();
    setBody(`
      <p>Code de la partie</p>
      <p class="lobby-code">${room.code}</p>
      <div class="lobby-qr">${qr.createSvgTag({ cellSize: 5, margin: 2 })}</div>
      <p class="lobby-hint">Tes amis scannent le QR code avec l'appareil photo,<br>ou tapent le code dans « Rejoindre une partie ».</p>`);
    setActions([['Lancer la partie', () => {
      room.send({ t: 'start', game: game.id });
      start(game);
    }, true], ['Annuler', onQuit]]);
    showPlayers();
  }

  // ----- Client -----
  async function join(c) {
    setTitle(null);
    setBody(`<p>Connexion à la partie ${c}…</p>`);
    setActions([['Annuler', onQuit]]);
    try {
      watch(await joinRoom(c));
    } catch (err) {
      return fail(err, () => join(c));
    }
    if (closed) return room.close();
    room.names = new Map();
    room.on('message', ({ data }) => {
      if (data?.t === 'lobby') {
        room.names = new Map(data.players);
        const g = games.find((x) => x.id === data.game);
        setTitle(g);
        showPlayers();
      } else if (data?.t === 'start') {
        const g = games.find((x) => x.id === data.game);
        if (g) start(g);
      } else if (data?.t === 'salon') location.hash = `#/salon/${c}`; // code d'un salon de jeux de société
      else if (data?.t === 'full') room.close('La partie est complète.');
    });
    room.send({ t: 'hello', name });
    setBody(`<p>Connecté à la partie <b>${c}</b> !</p><p class="lobby-hint">En attente que l'hôte lance la partie…</p>`);
    setActions([['Quitter', onQuit]]);
  }

  function askCode() {
    setTitle(null);
    setBody(`<input class="lobby-code-input" maxlength="4" placeholder="CODE" autocomplete="off" autocapitalize="characters">`);
    const field = $('.lobby-code-input');
    const go = () => {
      const c = cleanCode(field.value);
      if (c) join(c);
      else field.classList.add('bad');
    };
    field.onkeydown = (e) => { if (e.key === 'Enter') go(); }; // pas de "return false" : ça bloquerait la frappe
    setActions([['Rejoindre', go, true], ['Retour', onQuit]]);
    field.focus();
  }

  if (game) host();
  else if (cleanCode(code ?? '')) join(cleanCode(code));
  else askCode();

  return {
    quit() {
      closed = true;
      running?.quit();
      room?.close();
    },
  };
}
