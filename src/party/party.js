import './party.css';
import qrcode from 'qrcode-generator';
import { hostRoom, joinRoom } from '../core/net.js';
import { cleanCode } from '../core/netutil.js';
import { load, save } from '../core/store.js';
import { runGame } from '../core/index.js';
import { createRoom, addPlayer, publicRoom, act, botTurn, playBot, MAX_PLAYERS } from './room.js';

// Salon de jeux de société (repris de PartyZone). Pas de serveur : le navigateur de l'hôte
// fait tourner le salon (room.js) et le diffuse aux autres par PeerJS (core/net.js).
//   client -> hôte : { t: 'pz', a: action, b: corps }   (a = 'hello' pour entrer / revenir)
//   hôte -> client : { t: 'pz-room', room } | { t: 'pz-me', playerId } | { t: 'pz-err', error, params } | { t: 'pz-kicked' }
//   hôte -> tout arrivant : { t: 'salon' } (le formulaire « Rejoindre » générique redirige ici)
//   autres messages : ceux d'un jeu en direct (live, ex. Doodle Brigade), relayés à ce jeu
// Recharger la page garde sa place : chaque joueur garde son identifiant secret (localStorage),
// et l'hôte sauvegarde tout le salon pour le reprendre sous le même code.
const games = Object.fromEntries(Object.values(import.meta.glob('./games/*.js', { eager: true })).map((g) => [g.meta.id, g]));
const metas = Object.values(games).map((g) => g.meta);

const STRINGS = {
  nickname: 'Ton pseudo', createRoom: 'Créer un salon', join: 'Rejoindre', roomCode: 'Code du salon',
  copyLink: "Copier le lien d'invitation", copied: 'Lien copié ✔', leave: 'Quitter', players: 'Joueurs :', you: 'toi', library: 'Jeux',
  waitHost: "En attente de l'hôte…", start: 'Lancer', nPlayers: '{n} joueurs',
  history: 'Historique', h_start: '🎬 Début de la partie', h_move: '{name} a joué', backLobby: 'Retour au salon', draw: 'Match nul !', wins: '🏆 {name} gagne !', yourTurn: 'À toi de jouer',
  turnOf: 'Tour de {name}', rules: 'Règles', rulesBgg: 'Règles complètes sur BoardGameGeek',
  close: 'Fermer', addGhost: '+ Fantôme (bot)', ghost: 'Fantôme', kick: 'Retirer',
  noBotSupport: 'Ce jeu ne gère pas encore les fantômes',
  connecting: 'Connexion au salon {code}…', creating: 'Création du salon…', reconnecting: "Connexion à l'hôte perdue, nouvelle tentative…",
  kicked: "L'hôte t'a retiré du salon.", badCode: 'Code invalide (4 caractères)',
  liveOn: 'Partie en cours', liveBack: 'Revenir dans la partie',
  notFound: 'Introuvable', unknownPlayer: 'Joueur inconnu', alreadyStarted: 'Partie déjà commencée', roomFull: 'Salon plein',
  hostOnly: "Seul l'hôte peut faire ça", unknownGame: 'Jeu inconnu', playerCount: 'Ce jeu se joue de {min} à {max} joueurs',
  noGame: 'Aucune partie en cours', gameOver: 'Partie terminée', notYourTurn: "Ce n'est pas ton tour",
  badOption: 'Option invalide', badMove: 'Coup invalide', invalidCell: 'Case invalide', invalidColumn: 'Colonne invalide', columnFull: 'Colonne pleine',
};
// Une couleur par place dans le salon, passée aux jeux (jetons, dés...).
const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#d81b60', '#6d4c41', '#7cb342', '#3949ab', '#757575'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const fill = (s, params = {}) => s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');
const t = (key, params) => fill(STRINGS[key] ?? key, params);
const loc = (v) => (v && typeof v === 'object' ? (v.fr ?? v.en) : v);
const BOT_DELAY = 1100; // laisse le temps de voir le coup précédent

export function openParty(root, code, onQuit) {
  let net = null, room = null, closed = false, botTimer = 0, retry = 0;
  let host = null; // côté hôte : { state (room.js), me, peers: Map peerId -> playerId }
  let session = load('party', null); // { code, playerId, host? , room? (sauvegarde de l'hôte) }
  // Jeu en direct lancé depuis le salon : instance runGame, et relais des messages réseau vers lui
  let live = null, liveEmit = null, liveLeft = false;

  root.innerHTML = `
    <div class="party">
      <header class="party-head"><a href="#/" class="menu-back">‹ Jeux</a><h1>Jeux de société</h1></header>
      <p class="party-error" role="alert"></p>
      <section class="party-home">
        <input class="party-name" maxlength="20" placeholder="${t('nickname')}">
        <button class="primary party-create">${t('createRoom')}</button>
        <div class="row"><input class="party-code" placeholder="CODE" maxlength="4" autocomplete="off"><button class="party-join">${t('join')}</button></div>
      </section>
      <p class="party-wait" hidden></p>
      <div class="party-room" hidden>
        <section>
          <div class="party-invite"><div><span>${t('roomCode')}</span><div class="code"></div></div><div class="party-qr"></div></div>
          <div class="row"><button class="party-copy">${t('copyLink')}</button><button class="party-leave">${t('leave')}</button></div>
          <p class="note party-link"></p>
          <div>${t('players')} <span class="party-players"></span></div>
          <div class="row"><button class="party-bot" hidden>${t('addGhost')}</button></div>
        </section>
        <section class="party-lobby">
          <h2>${t('library')}</h2>
          <p class="party-waithost">${t('waitHost')}</p>
          <div class="games"></div>
        </section>
        <section class="party-play" hidden><div class="playgrid">
          <aside class="history"><button class="hist-toggle" aria-expanded="true">📜 <span>${t('history')}</span></button><ol class="hist-list"></ol></aside>
          <div class="playmain">
            <h2 class="game-name"></h2>
            <p class="status"></p>
            <div class="table"></div>
            <div class="board"></div>
            <div class="row"><button class="show-rules">${t('rules')}</button><button class="back-lobby" hidden>${t('backLobby')}</button></div>
          </div>
        </div></section>
      </div>
      <dialog class="rules-dlg"><h2></h2><div class="rules-body"></div>
        <p><a class="rules-link" target="_blank" rel="noopener">${t('rulesBgg')}</a></p>
        <form method="dialog"><button class="primary">${t('close')}</button></form></dialog>
    </div>`;
  const $ = (s) => root.querySelector(s);
  const showError = (key, params) => ($('.party-error').textContent = key ? t(key, params) : '');
  const wait = (text) => {
    $('.party-wait').hidden = !text;
    $('.party-wait').textContent = text ?? '';
    $('.party-home').hidden = !!text || !!room;
  };
  const remember = (s) => save('party', (session = s));

  // ----- Hôte : le salon tourne ici -----
  function publish() {
    const st = host.state;
    remember({ code: st.code, playerId: host.me, host: true, room: { ...st, newId: undefined } });
    for (const [peerId, pid] of host.peers) net.send({ t: 'pz-room', room: publicRoom(st, games, pid) }, peerId);
    room = publicRoom(st, games, host.me);
    draw();
    // Fantômes : jouent seuls après un petit délai
    clearTimeout(botTimer);
    const p = botTurn(st, games);
    if (p != null) botTimer = setTimeout(() => playBot(st, games, p) && publish(), BOT_DELAY);
  }

  const pubOf = (pid) => host.state.players.find((p) => p.id === pid)?.pub;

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
      else showError(e.message, e.params);
    }
  }

  async function startHost(saved) {
    wait(t('creating'));
    try {
      net = await hostRoom({ maxPlayers: MAX_PLAYERS, code: saved?.code });
    } catch (err) {
      wait(null);
      return $('.party-error').textContent = err.message;
    }
    if (closed) return net.close();
    const state = saved ? Object.assign(createRoom(saved.code), saved.room) : createRoom(net.code);
    host = { state, me: saved?.playerId, peers: new Map() };
    if (!saved) host.me = addPlayer(state, myName()).id;
    for (const p of state.players) p.online = p.bot || p.id === host.me; // les autres doivent revenir
    history.replaceState(null, '', `#/salon/${state.code}`); // sans relancer le routeur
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
      if (data?.t === 'hello') return net.send({ t: 'salon' }, from); // venu du formulaire « Rejoindre » générique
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
    wait(null);
    publish();
  }

  // ----- Client : envoie ses actions, affiche ce que l'hôte renvoie -----
  async function startClient(c) {
    wait(t(retry ? 'reconnecting' : 'connecting', { code: c }));
    try {
      net = await joinRoom(c);
    } catch (err) {
      if (closed) return;
      // L'hôte recharge peut-être sa page : on réessaie environ une minute
      if (retry && retry++ < 20) return setTimeout(() => !closed && startClient(c), 3000);
      retry = 0;
      wait(null);
      return ($('.party-error').textContent = err.message);
    }
    if (closed) return net.close();
    showError();
    net.on('message', ({ data }) => {
      if (data?.t === 'pz-room') {
        room = data.room;
        retry = 0;
        wait(null);
        draw();
      } else if (data?.t === 'pz-me') {
        remember({ code: c, playerId: data.playerId });
        history.replaceState(null, '', `#/salon/${c}`);
      } else if (data?.t === 'pz-err') showError(data.error, data.params);
      else if (data?.t === 'pz-kicked') {
        remember(null);
        alert(t('kicked'));
        onQuit();
      } else liveEmit?.('message', { from: room?.players[0]?.pub, data });
    });
    net.on('close', () => {
      if (closed) return;
      stopLive(); // relancé quand l'hôte renverra le salon

      retry++;
      startClient(c);
    });
    const mine = session?.code === c && !session.host ? session.playerId : undefined;
    net.send({ t: 'pz', a: 'hello', b: { playerId: mine, name: myName() } });
  }

  // Une action du joueur local (hôte : directement ; client : envoyée à l'hôte).
  function request(a, b = {}) {
    showError();
    if (host) hostAct(host.me, a, b);
    else net?.send({ t: 'pz', a, b });
  }

  // ----- Jeu en direct (Doodle Brigade) : plein écran chez chacun, le jeu gère lui-même le réseau -----
  // Il reçoit une « room » comme celle de core/net.js, mais dont les ids sont les ids publics du salon :
  // un joueur qui recharge sa page garde donc le même id dans le jeu.
  function startLive() {
    if (live || liveLeft) return;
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
    // « Menu » : l'hôte ramène tout le monde au salon ; un invité y revient seul (et peut repartir).
    live = runGame(games[room.gameId].live, () => {
      if (host) return request('lobby');
      liveLeft = true;
      stopLive();
      draw();
    }, liveRoom);
  }
  function stopLive() {
    live?.quit();
    live = liveEmit = null;
  }

  // ----- Affichage (repris de PartyZone) -----
  function showRules(g) {
    const dlg = $('.rules-dlg');
    dlg.querySelector('h2').textContent = loc(g.name);
    dlg.querySelector('.rules-body').innerHTML = loc(g.rules); // HTML de confiance : vient des fichiers games/
    dlg.querySelector('.rules-link').href = `https://boardgamegeek.com/boardgame/${g.bgg}`;
    dlg.querySelector('.rules-link').hidden = !g.bgg;
    dlg.showModal();
  }

  function draw() {
    $('.party-home').hidden = !!room || !$('.party-wait').hidden;
    $('.party-room').hidden = !room;
    if (!room) return;
    $('.party .code').textContent = room.code;
    const link = `${location.origin}${location.pathname}#/salon/${room.code}`;
    if ($('.party-qr').dataset.code !== room.code) {
      const qr = qrcode(0, 'M');
      qr.addData(link);
      qr.make();
      $('.party-qr').innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2 });
      $('.party-qr').dataset.code = room.code;
    }
    $('.party-copy').onclick = async () => {
      const ok = await navigator.clipboard?.writeText(link).then(() => true, () => false);
      $('.party-link').textContent = `${ok ? t('copied') + ' — ' : ''}${link}`;
    };
    $('.party-players').innerHTML = room.players
      .map((p, i) => `<b style="opacity:${p.online || p.bot ? 1 : 0.4}"><span style="color:${COLORS[i]}">●</span> ${p.bot ? '👻 ' : ''}${esc(p.name)}${i === 0 ? ' 👑' : ''}${i === room.me ? ` (${t('you')})` : ''}</b>`
        + (room.isHost && i > 0 && !room.state ? `<button class="kick" data-i="${i}" title="${t('kick')}" aria-label="${t('kick')}">✕</button>` : '')).join(', ');
    $('.party-players').querySelectorAll('.kick').forEach((b) => (b.onclick = () => request('kick', { index: +b.dataset.i })));
    $('.party-bot').hidden = !room.isHost || !!room.state;

    $('.party-lobby').hidden = !!room.state;
    $('.party-play').hidden = !room.state;
    $('.party').classList.toggle('playing', !!room.state);
    $('.party-waithost').hidden = room.isHost;
    const lib = $('.games');
    lib.innerHTML = metas.map((g) => `<div class="pz-game">
        <div class="icon" aria-hidden="true">${g.icon ?? ''}</div>
        <h3>${esc(loc(g.name))}</h3>
        <p>${esc(loc(g.summary))}<br>${t('nPlayers', { n: g.minPlayers === g.maxPlayers ? g.minPlayers : g.minPlayers + '–' + g.maxPlayers })}</p>
        ${room.isHost ? (g.options ?? []).map((o) => `<label class="row">${esc(loc(o.label))}
          <select data-game="${g.id}" data-opt="${o.id}">${o.choices.map((c) => `<option value="${c.id}">${esc(loc(c.label))}</option>`).join('')}</select></label>`).join('') : ''}
        <div class="row"><button data-rules="${g.id}">${t('rules')}</button>
        ${room.isHost ? `<button class="primary" data-id="${g.id}">${t('start')}</button>` : ''}</div></div>`).join('');
    lib.querySelectorAll('[data-id]').forEach((b) => (b.onclick = () => request('start', {
      gameId: b.dataset.id,
      options: Object.fromEntries([...lib.querySelectorAll(`select[data-game="${b.dataset.id}"]`)].map((s) => [s.dataset.opt, s.value])),
    })));
    lib.querySelectorAll('[data-rules]').forEach((b) => (b.onclick = () => showRules(games[b.dataset.rules].meta)));

    if (!room.state?.live) (stopLive(), (liveLeft = false));
    $('.history').hidden = $('.table').hidden = !!room.state?.live;
    if (!room.state) return;
    const game = games[room.gameId], meta = game.meta;
    if (room.state.live) {
      $('.game-name').textContent = loc(meta.name);
      $('.status').textContent = t('liveOn');
      $('.back-lobby').hidden = !room.isHost;
      $('.show-rules').onclick = () => showRules(meta);
      $('.board').innerHTML = `<button class="primary live-back">${t('liveBack')}</button>`;
      $('.live-back').onclick = () => ((liveLeft = false), startLive());
      return startLive();
    }
    const gt = (key, params) => (game.strings?.fr?.[key] != null ? fill(game.strings.fr[key], params) : t(key, params));
    const name = (i) => esc(room.players[i]?.name ?? '?');
    $('.game-name').textContent = loc(meta.name);
    const st = room.state;
    $('.status').innerHTML = game.status && st.winner == null ? game.status(st, { me: room.me, t: gt, players: room.players, colors: COLORS })
      : st.winner === 'draw' ? t('draw')
      : st.winner != null ? t('wins', { name: name(st.winner) })
      : st.turn === room.me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: name(st.turn) });
    renderTable(st, game, gt);
    renderHistory(gt);
    $('.back-lobby').hidden = !room.isHost;
    $('.show-rules').onclick = () => showRules(meta);
    game.render(st, $('.board'), { me: room.me, players: room.players, colors: COLORS, t: gt, play: (move) => request('move', { move }) });
  }

  // Joueurs en cercle autour d'une table, toi en bas ; game.seat(état, i, t) optionnel ajoute une info sous le pseudo.
  let lastCenter = '', histSeen = 0;
  function renderTable(st, game, gt) {
    const ps = room.players, n = ps.length, me = Math.max(room.me, 0);
    const now = st.winner != null ? [] : game.waitingFor ? game.waitingFor(st) : [st.turn];
    const table = $('.table');
    table.innerHTML = '<div class="felt"></div>' + ps.map((p, i) => {
      const a = Math.PI / 2 + (2 * Math.PI * ((i - me + n) % n)) / n;
      const info = game.seat?.(st, i, gt);
      const acted = room.history.length > histSeen && room.history.at(-1)?.p === i; // le joueur qui vient d'agir sautille
      return `<div class="seat ${acted ? 'acted' : ''} ${now.includes(i) ? 'on' : ''} ${p.online || p.bot ? '' : 'off'}" style="left:${50 + 44 * Math.cos(a)}%;top:${50 + 41 * Math.sin(a)}%;--c:${COLORS[i]}">
        <span class="av">${st.winner === i ? '🏆' : p.bot ? '👻' : esc([...p.name][0]?.toUpperCase() ?? '?')}</span><b>${esc(p.name)}${i === room.me ? ' ★' : ''}</b>${info != null ? `<small>${info}</small>` : ''}</div>`;
    }).join('');
    // Centre de la table : game.center(état, { t, me, colors }) optionnel, animé quand il change.
    const html = game.center?.(st, { t: gt, me, colors: COLORS }) ?? '';
    const felt = table.querySelector('.felt');
    felt.innerHTML = html;
    if (html !== lastCenter) [...felt.children].forEach((x) => x.classList.add('pop'));
    lastCenter = html;
  }

  // Historique : entrées { p, k, a } traduites par le jeu ; les cartes ('QH'…) sont affichées en clair.
  function renderHistory(gt) {
    const nm = (i) => (i == null ? '' : `<span style="color:${COLORS[i]}">●</span> ${esc(room.players[i]?.name ?? '?')}`);
    const faces = gt('faces').length === 3 ? gt('faces') : 'JQK';
    const rank = (r) => (r === 'T' ? '10' : 'JQK'.includes(r) ? faces['JQK'.indexOf(r)] : r);
    const cardTxt = (c) => (/^[2-9TJQKA][SHDC]$/.test(c) ? rank(c[0]) + { S: '♠', H: '♥', D: '♦', C: '♣' }[c[1]] : /^[2-9TJQKA]$/.test(c) ? rank(c) : esc(c));
    const fmt = (v) => (Array.isArray(v) ? v.map(cardTxt).join(' ') : v && typeof v === 'object' ? esc(loc(v) ?? '') : cardTxt(String(v ?? '')));
    const list = $('.hist-list'), atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 20;
    list.innerHTML = room.history.map((e, k) => {
      const a = Object.fromEntries(Object.entries(e.a ?? {}).map(([x, v]) => [x, fmt(v)]));
      return `<li class="${k >= histSeen && histSeen ? 'new' : ''}">${gt(e.k, { ...a, name: nm(e.p), who: nm(e.p), other: nm(e.a?.o) })}</li>`;
    }).join('');
    if (atBottom || !histSeen) list.scrollTop = list.scrollHeight;
    histSeen = room.history.length;
  }

  // ----- Boutons -----
  const nameInput = $('.party-name'), codeInput = $('.party-code');
  nameInput.value = load('name', '') ?? '';
  const myName = () => nameInput.value.trim() || 'Joueur';
  nameInput.oninput = () => save('name', nameInput.value.trim());
  $('.party-create').onclick = () => (showError(), startHost(null));
  $('.party-join').onclick = () => {
    const c = cleanCode(codeInput.value);
    if (!c) return showError('badCode');
    showError();
    startClient(c);
  };
  codeInput.onkeydown = (e) => {
    if (e.key === 'Enter') $('.party-join').click();
  };
  $('.party-bot').onclick = () => request('addBot', { name: `${t('ghost')} ${room.players.filter((p) => p.bot).length + 1}` });
  $('.back-lobby').onclick = () => request('lobby');
  $('.party-leave').onclick = () => (remember(null), onQuit());
  $('.hist-toggle').onclick = () => {
    const c = $('.playgrid').classList.toggle('closed');
    $('.hist-toggle').setAttribute('aria-expanded', !c);
  };

  // Lien d'invitation (#/salon/CODE) : on entre directement ; l'hôte qui recharge reprend son salon.
  const c = cleanCode(code ?? '');
  if (c && session?.code === c && session.host) startHost(session);
  else if (c && (load('name', '') || session?.code === c)) startClient(c);
  else if (c) {
    codeInput.value = c; // premier passage : on demande d'abord un pseudo
    nameInput.focus();
  }

  return {
    quit() {
      closed = true;
      clearTimeout(botTimer);
      stopLive();
      net?.close();
    },
  };
}
