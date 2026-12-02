import { salon, onSalon, request } from './salon.js';
import { games, loc, esc, fill, t, COLORS, showRules } from './registry.js';

// Table de jeu (#/table) : la partie en cours du salon (jeux de société), reprise de PartyZone :
// statut, joueurs autour d'une table, plateau dessiné par le jeu, historique.
export function openBoard(root) {
  root.innerHTML = `
    <div class="party table-view"><div class="playgrid">
      <aside class="history"><button class="hist-toggle" aria-expanded="true">📜 <span>${t('history')}</span></button><ol class="hist-list"></ol></aside>
      <div class="playmain">
        <header class="party-head"><a href="#/" class="menu-back">‹ Jeux</a><h1 class="game-name"></h1></header>
        <p class="party-error" role="alert"></p>
        <p class="status"></p>
        <div class="table"></div>
        <div class="board"></div>
        <div class="row"><button class="show-rules">${t('rules')}</button><button class="back-lobby" hidden>${t('backLobby')}</button></div>
      </div>
    </div></div>`;
  const $ = (s) => root.querySelector(s);
  $('.back-lobby').onclick = () => request('lobby');
  $('.hist-toggle').onclick = () => {
    const c = $('.playgrid').classList.toggle('closed');
    $('.hist-toggle').setAttribute('aria-expanded', !c);
  };

  let lastCenter = '', histSeen = 0;
  function draw() {
    const room = salon.room, game = room?.state && games[room.gameId];
    $('.party-error').textContent = salon.error;
    if (!game || game.live) return (location.hash = '#/'); // plus de partie (ou jeu plein écran) : retour au hub
    const st = room.state, meta = game.meta;
    const gt = (key, params) => (game.strings?.fr?.[key] != null ? fill(game.strings.fr[key], params) : t(key, params));
    const name = (i) => esc(room.players[i]?.name ?? '?');
    $('.game-name').textContent = loc(meta.name);
    $('.status').innerHTML = game.status && st.winner == null ? game.status(st, { me: room.me, t: gt, players: room.players, colors: COLORS })
      : st.winner === 'draw' ? t('draw')
      : st.winner != null ? t('wins', { name: name(st.winner) })
      : st.turn === room.me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: name(st.turn) });
    renderTable(room, st, game, gt);
    renderHistory(room, gt);
    $('.back-lobby').hidden = !room.isHost;
    $('.show-rules').onclick = () => showRules(meta);
    game.render(st, $('.board'), { me: room.me, players: room.players, colors: COLORS, t: gt, play: (move) => request('move', { move }) });
  }

  // Joueurs en cercle autour d'une table, toi en bas ; game.seat(état, i, t) optionnel ajoute une info sous le pseudo.
  function renderTable(room, st, game, gt) {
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
  function renderHistory(room, gt) {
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

  const off = onSalon(draw);
  draw();
  return { quit: off };
}
