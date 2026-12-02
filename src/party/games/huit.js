// 8 américain (jeu de cartes traditionnel) : posez une carte de même couleur ou de même valeur, videz votre main.
import { deck52, shuffle, card, esc, SUITS, SYM, CARD_CSS, CARD_STRINGS } from './lib/cards.js';

export const meta = {
  id: 'huit',
  name: { fr: '8 américain', en: 'Crazy Eights' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: { fr: 'Même couleur ou même valeur ! Le 8 change la couleur, la Dame fait piocher. Videz votre main.', en: 'Match suit or rank! 8 changes the suit, the Queen makes others draw. Empty your hand.' },
  rules: {
    fr: `<p><b>Cartes :</b> 52 cartes. Chacun reçoit 7 cartes (5 à partir de 5 joueurs). Une carte est retournée pour lancer la défausse.</p>
      <p><b>À votre tour :</b> posez une carte de la <b>même couleur</b> ou de la <b>même valeur</b> que la carte du dessus. Sinon, piochez une carte : si elle est jouable vous pouvez la poser, sinon c'est au suivant.</p>
      <p><b>Cartes spéciales :</b></p><ul>
      <li>🌈 <b>8</b> : se pose sur n'importe quoi, et vous choisissez la nouvelle couleur.</li>
      <li>➕ <b>Dame</b> : le joueur suivant pioche 2 cartes et passe son tour… sauf s'il pose lui aussi une Dame : les pénalités s'additionnent pour le suivant.</li>
      <li>🛑 <b>Valet</b> : le joueur suivant passe son tour.</li>
      <li>🔄 <b>As</b> : le sens du jeu s'inverse (à 2 joueurs, vous rejouez).</li></ul>
      <p>Le premier à vider sa main gagne.</p>`,
    en: `<p><b>Cards:</b> 52 cards. Everyone gets 7 cards (5 with 5+ players). One card is turned up to start the discard pile.</p>
      <p><b>On your turn:</b> play a card of the <b>same suit</b> or <b>same rank</b> as the top card. Otherwise draw one card: if it's playable you may play it, otherwise the turn passes.</p>
      <p><b>Special cards:</b></p><ul>
      <li>🌈 <b>8</b>: can be played on anything, and you choose the new suit.</li>
      <li>➕ <b>Queen</b>: the next player draws 2 cards and loses their turn… unless they play a Queen too: penalties add up for the next one.</li>
      <li>🛑 <b>Jack</b>: the next player skips their turn.</li>
      <li>🔄 <b>Ace</b>: reverses the direction of play (with 2 players, you play again).</li></ul>
      <p>The first to empty their hand wins.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><g stroke="#0004" stroke-width="2"><rect x="24" y="12" width="38" height="56" rx="5" fill="#fff" transform="rotate(-8 43 40)"/>
    <rect x="56" y="12" width="38" height="56" rx="5" fill="#fff" transform="rotate(8 75 40)"/></g>
    <text x="43" y="50" font-size="26" font-weight="800" text-anchor="middle" fill="#d32f2f" transform="rotate(-8 43 40)">8</text>
    <text x="76" y="50" font-size="26" text-anchor="middle" transform="rotate(8 75 40)">♣</text></svg>`,
};

export const strings = {
  fr: { ...CARD_STRINGS.fr, draw: 'Piocher', drawN: 'Piocher {n}', pass: 'Passer', pick: 'Choisissez la couleur', suit: 'Couleur demandée', deck: 'Pioche', last: 'Carte !',
    penalty: '+{n} à piocher', cards: '{n} cartes', notPlayable: 'Carte non jouable', mustPlayDrawn: 'Jouez la carte piochée ou passez', badSuit: 'Couleur invalide', you: 'vous' },
  en: { ...CARD_STRINGS.en, draw: 'Draw', drawN: 'Draw {n}', pass: 'Pass', pick: 'Choose the suit', suit: 'Current suit', deck: 'Deck', last: 'Last card!',
    penalty: '+{n} to draw', cards: '{n} cards', notPlayable: 'Card not playable', mustPlayDrawn: 'Play the drawn card or pass', badSuit: 'Invalid suit', you: 'you' },
};

export function setup(n) {
  const deck = shuffle(deck52()), size = n >= 8 ? 4 : n >= 5 ? 5 : 7;
  const hands = Array.from({ length: n }, () => deck.splice(0, size));
  const top = deck.pop();
  // pending = cartes à piocher (Dames cumulées) ; drew = carte que le joueur vient de piocher et peut encore poser.
  return { n, hands, deck, discard: [top], suit: top[1], dir: 1, turn: 0, pending: 0, drew: null, winner: null };
}

export const playable = (s, c) => (s.pending ? c[0] === 'Q' : c[0] === '8' || c[1] === s.suit || c[0] === s.discard.at(-1)[0]);

function draw(s, p, k) {
  const got = [];
  for (let i = 0; i < k; i++) {
    if (!s.deck.length) s.deck = shuffle(s.discard.splice(0, s.discard.length - 1)); // on garde la carte du dessus
    if (!s.deck.length) break;
    got.push(s.deck.pop());
  }
  s.hands[p].push(...got);
  return got;
}

const next = (s, steps = 1) => { s.turn = (((s.turn + s.dir * steps) % s.n) + s.n) % s.n; s.drew = null; };

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  const s = structuredClone(state);
  if (mv === 'draw') {
    if (s.drew) throw new Error('mustPlayDrawn');
    if (s.pending) { draw(s, p, s.pending); s.pending = 0; next(s); return s; }
    const [c] = draw(s, p, 1);
    if (c && playable(s, c)) s.drew = c; else next(s);
    return s;
  }
  if (mv === 'pass') {
    if (!s.drew) throw new Error('badMove');
    next(s);
    return s;
  }
  const c = mv?.play;
  if (!s.hands[p].includes(c)) throw new Error('badMove');
  if (s.drew && c !== s.drew) throw new Error('mustPlayDrawn');
  if (!playable(s, c)) throw new Error('notPlayable');
  if (c[0] === '8' && !(typeof mv.suit === 'string' && mv.suit.length === 1 && SUITS.includes(mv.suit))) throw new Error('badSuit');
  s.hands[p].splice(s.hands[p].indexOf(c), 1);
  s.discard.push(c);
  s.suit = c[0] === '8' ? mv.suit : c[1];
  if (!s.hands[p].length) { s.winner = p; return s; }
  if (c[0] === 'Q') s.pending += 2;
  if (c[0] === 'A') s.dir = -s.dir;
  next(s, c[0] === 'J' || (c[0] === 'A' && s.n === 2) ? 2 : 1);
  return s;
}

export function view(s, me) {
  return { ...s, hands: s.hands.map((h, i) => (i === me ? h : h.map(() => 0))), deck: s.deck.length, discard: s.discard.slice(-4) };
}

const bestSuit = h => [...SUITS].reduce((a, b) => (h.filter(c => c[1] === b).length > h.filter(c => c[1] === a).length ? b : a));

export function bot(s, p) {
  const h = s.hands[p];
  const opts = (s.drew ? [s.drew] : h).filter(c => playable(s, c));
  const c = opts.find(c => c[0] !== '8') ?? opts[0]; // garde ses 8 pour la fin
  if (c) return c[0] === '8' ? { play: c, suit: bestSuit(h.filter(x => x !== c).length ? h.filter(x => x !== c) : h) } : { play: c };
  return s.drew ? 'pass' : 'draw';
}

const CSS = CARD_CSS + `
  .hu { display:grid; grid-template-columns:1fr 210px; gap:16px; align-items:start; }
  @media (max-width:700px) { .hu { grid-template-columns:1fr; } }
  .hu-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .hu-table { display:flex; align-items:center; justify-content:center; gap:28px; flex-wrap:wrap; min-height:120px; }
  .hu-deck { padding:0; border:none; background:none; position:relative; }
  .hu-deck small { position:absolute; bottom:-20px; left:0; right:0; text-align:center; }
  .hu-suit { font-size:2.6rem; line-height:1; text-align:center; }
  .hu-suit.red { color:#d32f2f; }
  .hu-dir { font-size:2rem; transition:transform .4s; }
  .hu-pen { font-size:1.4rem; font-weight:800; color:#e53935; animation:hu-pulse 1s infinite; }
  @keyframes hu-pulse { 50% { transform:scale(1.15) } }
  .hu-pl { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:8px; border-left:5px solid; margin-bottom:4px; flex-wrap:wrap; }
  .hu-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .hu-pl b { margin-left:auto; }
  .hu-uno { font-size:.75rem; background:#e53935; color:#fff; padding:2px 8px; border-radius:10px; font-weight:700; }
  .hu-act { display:flex; gap:10px; margin-top:14px; flex-wrap:wrap; align-items:center; }
  .hu-suits button { font-size:1.6rem; padding:4px 14px; }
  .pc-hand button.ok .pc { box-shadow:0 0 0 3px #43a047; }
  .hu-bg { position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }
  .hu-bg.rainbow { inset:14% 8%; width:auto; height:auto; border-radius:50%; opacity:.4; background:conic-gradient(#e53935 0 25%,#1e88e5 0 50%,#43a047 0 75%,#fdd835 0); }
  .hu-bg.plus { display:grid; place-items:center; font:900 4.2em/1 system-ui,sans-serif; color:#8e24aa; opacity:.25; }
  .pc.big .hu-bg.plus { font-size:6.4em; }
  .hu-bg.spin { animation:hu-spin 6s linear infinite; }
  @keyframes hu-spin { to { transform:rotate(360deg) } }
  .pc b, .pc i { text-shadow:0 0 3px #fff, 0 0 3px #fff; }
`;

// Symbole derrière les cartes spéciales, pour comprendre leur effet d'un coup d'œil.
const deco = c => ({ 8: '<span class="hu-bg rainbow"></span>', Q: '<span class="hu-bg plus">+</span>',
  J: '<svg class="hu-bg" viewBox="0 0 100 100"><path d="M30 5h40l25 25v40L70 95H30L5 70V30z" fill="#e53935" opacity=".28"/><rect x="22" y="44" width="56" height="12" rx="3" fill="#fff" opacity=".7"/></svg>',
  A: '<svg class="hu-bg spin" viewBox="0 0 100 100" fill="none" stroke="#1e88e5" stroke-width="9" opacity=".35"><path d="M80 50a30 30 0 0 1-52 20M20 50a30 30 0 0 1 52-20"/><path d="M72 14v18H54M28 86V68h18" stroke-linejoin="round"/></svg>' })[c?.[0]] ?? '';

let eight = null, lastTop = null;

export function render(s, el, { me, play, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const mine = s.turn === me && s.winner == null;
  const hand = s.hands[me] ?? [];
  if (!mine || !hand.includes(eight)) eight = null;
  const top = s.discard.at(-1), fresh = top !== lastTop || s.discard.length === 1 && lastTop === null;
  lastTop = top;
  const ok = c => mine && playable(s, c) && (!s.drew || c === s.drew);
  const deckN = typeof s.deck === 'number' ? s.deck : s.deck.length;

  el.innerHTML = `<style>${CSS}</style><div class="hu"><div>
      <div class="hu-box"><div class="hu-table">
        <button class="hu-deck" id="huDraw" ${mine && !s.drew ? '' : 'disabled'} aria-label="${t('draw')}">${card(0, t, 'big')}<small>${deckN}</small></button>
        ${card(top, t, `big ${fresh ? 'new' : ''}`, deco(top))}
        <div><div class="hu-suit ${'HD'.includes(s.suit) ? 'red' : ''}" title="${t('suit')}">${SYM[s.suit]}</div><small>${t(s.suit)}</small></div>
        <div class="hu-dir">${s.dir > 0 ? '↻' : '↺'}</div>
        ${s.pending ? `<div class="hu-pen">${t('penalty', { n: s.pending })}</div>` : ''}</div></div>
      <div class="hu-box"><div class="pc-hand">${hand.map(c => `<button data-c="${c}" class="${ok(c) ? 'ok' : ''} ${eight === c ? 'sel' : ''}" ${ok(c) ? '' : 'disabled'}>${card(c, t, '', deco(c))}</button>`).join('')}</div>
        ${eight ? `<div class="hu-act hu-suits"><b>${t('pick')}</b>${[...SUITS].map(x => `<button data-s="${x}" style="color:${'HD'.includes(x) ? '#d32f2f' : 'inherit'}" aria-label="${t(x)}">${SYM[x]}</button>`).join('')}</div>`
          : mine ? `<div class="hu-act">${s.drew ? `<button data-a="pass">${t('pass')}</button>` : `<button class="primary" data-a="draw">${s.pending ? t('drawN', { n: s.pending }) : t('draw')}</button>`}</div>` : ''}</div></div>
    <div class="hu-box">${players.map((_, i) => `<div class="hu-pl ${i === s.turn && s.winner == null ? 'turn' : ''}" style="border-color:${colors[i]}">
      ${name(i)}${i === me ? ` (${t('you')})` : ''}${s.hands[i].length === 1 ? `<span class="hu-uno">${t('last')}</span>` : ''}<b>${t('cards', { n: s.hands[i].length })}</b></div>`).join('')}
      <p style="margin-bottom:0">${t('deck')} : ${deckN}</p></div></div>`;

  el.querySelectorAll('[data-c]').forEach(b => (b.onclick = () => {
    const c = b.dataset.c;
    if (c[0] === '8') { eight = c; render(s, el, { me, play, t, players, colors }); } else play({ play: c });
  }));
  el.querySelectorAll('[data-s]').forEach(b => (b.onclick = () => { const c = eight; eight = null; play({ play: c, suit: b.dataset.s }); }));
  el.querySelectorAll('[data-a]').forEach(b => (b.onclick = () => play(b.dataset.a)));
  const d = el.querySelector('#huDraw');
  if (d) d.onclick = () => play('draw');
}

export const seat = (s, i) => `🂠 ${s.hands[i].length}${s.hands[i].length === 1 ? ' ❗' : ''}`;

Object.assign(strings.fr, { h_play: '{name} pose {cards}', h_suit: '{name} demande {s}', h_draw: '{name} pioche', h_drawN: '{name} pioche {n} cartes', h_pass: '{name} passe' });
Object.assign(strings.en, { h_play: '{name} plays {cards}', h_suit: '{name} calls {s}', h_draw: '{name} draws', h_drawN: '{name} draws {n} cards', h_pass: '{name} passes' });
export function describe(b, p, mv) {
  if (mv === 'draw') return b.pending ? { k: 'h_drawN', a: { n: b.pending } } : { k: 'h_draw' };
  if (mv === 'pass') return { k: 'h_pass' };
  return [{ k: 'h_play', a: { cards: [mv.play] } }, ...(mv.play[0] === '8' ? [{ k: 'h_suit', a: { s: SYM[mv.suit] } }] : [])];
}
export const center = (s, { t }) => card(s.discard.at(-1), t, 'small', deco(s.discard.at(-1))) + (s.pending ? ` +${s.pending}` : '');
