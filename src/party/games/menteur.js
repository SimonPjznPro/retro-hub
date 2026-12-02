// Le Menteur (jeu de cartes traditionnel) : posez vos cartes face cachée en annonçant leur valeur… vraie ou pas.
import { deck52, shuffle, card, label, esc, CARD_CSS, CARD_STRINGS } from './lib/cards.js';

export const meta = {
  id: 'menteur',
  name: { fr: 'Le Menteur', en: 'Liar' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: { fr: 'Bluffez en posant vos cartes face cachée. Videz votre main sans vous faire prendre.', en: 'Bluff while playing cards face down. Empty your hand without getting caught.' },
  rules: {
    fr: `<p><b>Cartes :</b> les 52 cartes sont distribuées à tous les joueurs.</p>
      <p><b>À votre tour :</b> posez 1 à 4 cartes face cachée sur le tas en annonçant leur valeur. Celui qui commence un tas choisit la valeur ; ensuite tout le monde doit annoncer cette même valeur, qu'il en ait ou non !</p>
      <p><b>Menteur !</b> : au début de votre tour, au lieu de jouer, vous pouvez accuser le joueur précédent. Ses cartes sont retournées : s'il a menti (au moins une carte n'a pas la valeur annoncée), il ramasse tout le tas ; sinon, c'est vous qui le ramassez. Celui qui ne ramasse pas commence un nouveau tas.</p>
      <p><b>Carré :</b> dès qu'un joueur a les 4 cartes d'une même valeur en main (à la distribution ou en ramassant le tas), il les retire du jeu.</p>
      <p><b>Victoire :</b> quand un joueur pose ses dernières cartes, le suivant peut l'accuser. S'il n'accuse pas, ou si le joueur disait vrai, celui-ci gagne.</p>`,
    en: `<p><b>Cards:</b> all 52 cards are dealt to the players.</p>
      <p><b>On your turn:</b> place 1 to 4 cards face down on the pile and announce their rank. Whoever starts a pile chooses the rank; then everyone must announce that same rank, whether they have it or not!</p>
      <p><b>Liar!</b>: at the start of your turn, instead of playing, you may accuse the previous player. Their cards are flipped: if they lied (at least one card is not the announced rank), they pick up the whole pile; otherwise you do. Whoever doesn't pick up starts a new pile.</p>
      <p><b>Four of a kind:</b> as soon as a player holds all 4 cards of a rank (when dealt or after picking up the pile), they remove them from the game.</p>
      <p><b>Victory:</b> when a player plays their last cards, the next player may accuse them. If they don't, or if the player told the truth, that player wins.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><g stroke="#fff" stroke-width="3"><rect x="22" y="16" width="34" height="50" rx="5" fill="#3949ab" transform="rotate(-10 39 41)"/>
    <rect x="48" y="14" width="34" height="50" rx="5" fill="#3949ab"/></g>
    <circle cx="92" cy="30" r="16" fill="#e53935"/><text x="92" y="38" font-size="22" font-weight="800" text-anchor="middle" fill="#fff">!</text></svg>`,
};

export const strings = {
  fr: { ...CARD_STRINGS.fr, call: 'Menteur !', accept: 'Laisser passer', play: 'Poser {n} carte(s)', choose: 'Choisissez la valeur annoncée', claim: '{name} annonce {n} × {r}',
    newPile: 'Nouveau tas : choisissez vos cartes et la valeur à annoncer', pile: 'Tas : {n} cartes', lied: '{name} mentait ! Il ramasse le tas.', honest: '{name} disait vrai ! {caller} ramasse le tas.',
    lastCards: '{name} a posé ses dernières cartes : accusez-le ou laissez-le gagner.', cards: '{n} cartes', badRank: 'Valeur invalide', badCards: 'Cartes invalides', you: 'vous', fours: '🗑️ {name} a un carré et retire du jeu : {cards}' },
  en: { ...CARD_STRINGS.en, call: 'Liar!', accept: 'Let it go', play: 'Play {n} card(s)', choose: 'Choose the announced rank', claim: '{name} claims {n} × {r}',
    newPile: 'New pile: pick your cards and the rank to announce', pile: 'Pile: {n} cards', lied: '{name} was lying! They pick up the pile.', honest: '{name} told the truth! {caller} picks up the pile.',
    lastCards: '{name} played their last cards: accuse them or let them win.', cards: '{n} cards', badRank: 'Invalid rank', badCards: 'Invalid cards', you: 'you', fours: '🗑️ {name} has four of a kind and removes: {cards}' },
};

const RANKS = 'A23456789TJQK';
const sortHand = h => h.sort((a, b) => RANKS.indexOf(a[0]) - RANKS.indexOf(b[0]) || a.localeCompare(b));

// Carré en main (les 4 cartes d'une valeur) : retiré du jeu. Une main vidée ainsi gagne.
function dropFours(s, p) {
  const ranks = [...RANKS].filter(r => s.hands[p].filter(c => c[0] === r).length === 4);
  if (!ranks.length) return;
  s.hands[p] = s.hands[p].filter(c => !ranks.includes(c[0]));
  s.fours.push({ p, ranks });
  if (!s.hands[p].length && s.winner == null) s.winner = p;
}

export function setup(n) {
  const hands = Array.from({ length: n }, () => []);
  shuffle(deck52()).forEach((c, i) => hands[i % n].push(c));
  // last = dernier coup posé (accusable), empty = joueur qui vient de vider sa main, fours = carrés retirés au dernier ramassage.
  const s = { n, hands: hands.map(sortHand), pile: [], rank: null, last: null, reveal: null, empty: null, fours: [], turn: 0, seq: 0, winner: null };
  for (let p = 0; p < n; p++) dropFours(s, p);
  return s;
}

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  const s = structuredClone(state);
  if (mv === 'call') {
    if (!s.last) throw new Error('badMove');
    const liar = s.last.p, lie = s.last.cards.some(c => c[0] !== s.rank);
    const loser = lie ? liar : p;
    s.hands[loser] = sortHand([...s.hands[loser], ...s.pile]);
    s.fours = [];
    dropFours(s, loser);
    s.reveal = { caller: p, liar, cards: s.last.cards, lie, rank: s.rank, id: ++s.seq };
    s.pile = []; s.rank = null; s.last = null;
    if (s.empty != null && !lie) s.winner ??= s.empty;
    s.empty = null;
    s.turn = lie ? p : liar;
    return s;
  }
  if (s.empty != null) {
    if (mv !== 'accept') throw new Error('badMove');
    s.winner = s.empty;
    return s;
  }
  const cards = mv?.play;
  if (!Array.isArray(cards) || !cards.length || cards.length > 4 || new Set(cards).size !== cards.length || !cards.every(c => s.hands[p].includes(c)))
    throw new Error('badCards');
  if (!s.rank) {
    if (typeof mv.rank !== 'string' || mv.rank.length !== 1 || !RANKS.includes(mv.rank)) throw new Error('badRank');
    s.rank = mv.rank;
  }
  s.hands[p] = s.hands[p].filter(c => !cards.includes(c));
  s.pile.push(...cards);
  s.last = { p, cards };
  if (!s.hands[p].length) s.empty = p;
  s.turn = (p + 1) % s.n;
  return s;
}

// Les cartes posées restent secrètes jusqu'à une accusation.
export function view(s, me) {
  return { ...s, hands: s.hands.map((h, i) => (i === me ? h : h.map(() => 0))), pile: s.pile.length, last: s.last && { p: s.last.p, cards: s.last.cards.map(() => 0) } };
}

export function bot(s, p) {
  const h = s.hands[p], count = r => h.filter(c => c[0] === r).length;
  if (s.last) {
    // Impossible d'avoir plus de 4 cartes d'une valeur : on accuse ; sinon parfois au hasard.
    if (count(s.rank) + s.last.cards.length > 4 || Math.random() < (s.empty != null ? 0.6 : 0.2)) return 'call';
    if (s.empty != null) return 'accept';
  }
  if (!s.rank) {
    const r = [...RANKS].reduce((a, b) => (count(b) > count(a) ? b : a));
    return { play: h.filter(c => c[0] === r).slice(0, 4), rank: r };
  }
  const truth = h.filter(c => c[0] === s.rank);
  return { play: truth.length ? truth.slice(0, 4) : [h[0]] };
}

const CSS = CARD_CSS + `
  .mt { display:grid; grid-template-columns:1fr 210px; gap:16px; align-items:start; }
  @media (max-width:700px) { .mt { grid-template-columns:1fr; } }
  .mt-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .mt-pl { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:8px; border-left:5px solid; margin-bottom:4px; }
  .mt-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .mt-pl b { margin-left:auto; }
  .mt-claim { font-size:1.4rem; font-weight:700; display:flex; align-items:center; gap:14px; flex-wrap:wrap; }
  .mt-reveal { padding:10px; border-radius:10px; margin-bottom:12px; }
  .mt-reveal.lie { background:#e5393533; } .mt-reveal.true { background:#43a04733; }
  .mt-ranks { display:flex; flex-wrap:wrap; gap:6px; margin:8px 0; }
  .mt-ranks button.sel { outline:3px solid var(--accent); }
  .mt-spread { display:flex; gap:8px; margin-bottom:8px; } /* cartes révélées écartées pour bien les voir */
  .mt-fours { margin:0 0 10px; display:flex; align-items:center; gap:6px; flex-wrap:wrap; }
  .mt-act { display:flex; gap:10px; margin-top:12px; flex-wrap:wrap; }
  .mt-call { background:#e53935; color:#fff; font-weight:700; }
  .mt-shake { animation:mt-shake .5s; }
  @keyframes mt-shake { 20%,60% { transform:translateX(-6px) } 40%,80% { transform:translateX(6px) } }
`;

let sel = new Set(), pickRank = null, lastReveal = 0;

export function render(s, el, { me, play, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const plain = i => esc(players[i]?.name ?? '?');
  const mine = s.turn === me && s.winner == null;
  const hand = s.hands[me] ?? [];
  sel = new Set([...sel].filter(c => hand.includes(c)));
  if (s.rank) pickRank = null;
  const pileN = typeof s.pile === 'number' ? s.pile : s.pile.length;

  const R = s.reveal, fresh = R && R.id !== lastReveal;
  lastReveal = R?.id ?? 0;
  const reveal = R && !s.last ? `<div class="mt-reveal ${R.lie ? 'lie' : 'true'} ${fresh ? 'mt-shake' : ''}">
      <div class="mt-spread">${R.cards.map(c => card(c, t, fresh ? 'new' : '')).join('')}</div>
      ${t('claim', { name: name(R.liar), n: R.cards.length, r: label(R.rank, t) })} — ${R.lie ? t('lied', { name: plain(R.liar) }) : t('honest', { name: plain(R.liar), caller: plain(R.caller) })}</div>` : '';

  const claim = s.last ? `<div class="mt-claim"><span class="pc-stack">${s.last.cards.map(() => card(0, t)).join('')}</span>
      ${t('claim', { name: name(s.last.p), n: s.last.cards.length, r: label(s.rank, t) })}</div>` : '';

  let act = '';
  if (mine && s.empty != null) act = `<p><b>${t('lastCards', { name: name(s.empty) })}</b></p>
      <div class="mt-act"><button class="mt-call" data-a="call">🗣️ ${t('call')}</button><button data-a="accept">${t('accept')}</button></div>`;
  else if (mine) act = `${!s.rank ? `<p style="margin-top:0"><b>${t('newPile')}</b></p><div class="mt-ranks">${[...RANKS].map(r =>
      `<button data-r="${r}" class="${pickRank === r ? 'sel' : ''}">${label(r, t)}</button>`).join('')}</div>` : ''}
      <div class="mt-act"><button class="primary" id="mtPlay"></button>${s.last ? `<button class="mt-call" data-a="call">🗣️ ${t('call')}</button>` : ''}</div>`;

  const fours = (s.fours ?? []).map(f => `<p class="mt-fours">${t('fours', { name: name(f.p), cards: f.ranks.map(r => [...'SHDC'].map(x => card(r + x, t, 'small')).join('')).join(' ') })}</p>`).join('');
  el.innerHTML = `<style>${CSS}</style><div class="mt"><div>
      <div class="mt-box">${reveal}${fours}${claim}<p style="margin-bottom:0">${t('pile', { n: pileN })}</p></div>
      <div class="mt-box"><div class="pc-hand">${hand.map(c => `<button data-c="${c}" class="${sel.has(c) ? 'sel' : ''}" ${mine && s.empty == null ? '' : 'disabled'}>${card(c, t)}</button>`).join('')}</div>${act}</div></div>
    <div class="mt-box">${players.map((_, i) => `<div class="mt-pl ${i === s.turn && s.winner == null ? 'turn' : ''}" style="border-color:${colors[i]}">
      ${name(i)}${i === me ? ` (${t('you')})` : ''}<b>${t('cards', { n: s.hands[i].length })}</b></div>`).join('')}</div></div>`;

  const btn = el.querySelector('#mtPlay');
  const update = () => {
    if (!btn) return;
    btn.textContent = t('play', { n: sel.size });
    btn.disabled = !sel.size || sel.size > 4 || (!s.rank && !pickRank);
  };
  el.querySelectorAll('[data-c]').forEach(b => (b.onclick = () => {
    const c = b.dataset.c;
    if (sel.has(c)) sel.delete(c); else if (sel.size < 4) sel.add(c);
    b.classList.toggle('sel', sel.has(c));
    update();
  }));
  el.querySelectorAll('[data-r]').forEach(b => (b.onclick = () => {
    pickRank = b.dataset.r;
    el.querySelectorAll('[data-r]').forEach(x => x.classList.toggle('sel', x === b));
    update();
  }));
  update();
  if (btn) btn.onclick = () => { play(s.rank ? { play: [...sel] } : { play: [...sel], rank: pickRank }); sel.clear(); };
  el.querySelectorAll('[data-a]').forEach(b => (b.onclick = () => play(b.dataset.a)));
}

export const seat = (s, i) => `🂠 ${s.hands[i].length}`;

Object.assign(strings.fr, { h_claim: '{name} pose {n} carte(s) en annonçant {r}', h_lie: '{name} crie « Menteur ! » : {other} mentait ({cards}) et ramasse le tas', h_true: '{name} crie « Menteur ! » mais {other} disait vrai ({cards}) : il ramasse le tas', h_accept: '{name} laisse passer', h_fours: '{other} retire un carré de {r}' });
Object.assign(strings.en, { h_claim: '{name} plays {n} card(s) claiming {r}', h_lie: '{name} calls "Liar!": {other} lied ({cards}) and picks up the pile', h_true: '{name} calls "Liar!" but {other} told the truth ({cards}): they pick up the pile', h_accept: '{name} lets it go', h_fours: '{other} removes four {r}' });
export function describe(b, p, mv, a) {
  if (mv === 'accept') return { k: 'h_accept' };
  if (mv === 'call') return [{ k: a.reveal.lie ? 'h_lie' : 'h_true', a: { o: a.reveal.liar, cards: a.reveal.cards } },
    ...a.fours.map(f => ({ k: 'h_fours', a: { o: f.p, r: f.ranks } }))];
  return { k: 'h_claim', a: { n: mv.play.length, r: a.rank } };
}
export function center(s, { t }) {
  const n = typeof s.pile === 'number' ? s.pile : s.pile.length;
  return n ? `<span class="pc-stack">${Array.from({ length: Math.min(n, 5) }, () => card(0, t, 'small')).join('')}</span> ${n}` : '';
}
