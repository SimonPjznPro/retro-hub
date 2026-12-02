// Président (jeu de cartes traditionnel) : videz votre main le premier pour devenir Président.
import { deck52, shuffle, card, esc, CARD_CSS, CARD_STRINGS } from './lib/cards.js';

export const meta = {
  id: 'president',
  name: { fr: 'Président', en: 'President' },
  bgg: null,
  minPlayers: 3,
  maxPlayers: 10,
  summary: { fr: 'Débarrassez-vous de vos cartes en premier. Le 2 est la plus forte.', en: 'Be first to empty your hand. 2 is the highest card.' },
  options: [{ id: 'rounds', label: { fr: 'Manches', en: 'Rounds' }, choices: ['5', '3', '7', '1'].map(id => ({ id, label: { fr: `${id} manche${id > 1 ? 's' : ''}`, en: `${id} round${id > 1 ? 's' : ''}` } })) }],
  rules: {
    fr: `<p><b>Cartes :</b> 52 cartes distribuées à tous. Ordre, de la plus faible à la plus forte : 3, 4, 5, 6, 7, 8, 9, 10, V, D, R, As, <b>2</b>.</p>
      <p><b>Le pli :</b> le premier joueur pose 1 à 4 cartes de même valeur. Les suivants doivent poser <i>le même nombre</i> de cartes, de valeur égale ou supérieure, ou passer. On peut rejouer plus tard dans le même pli après avoir passé.</p>
      <p>Quand tous les autres ont passé, le dernier à avoir joué ramasse le pli et recommence. Poser un ou des <b>2</b> ferme le pli immédiatement.</p>
      <p><b>Fin de manche :</b> le premier à vider sa main devient <b>Président</b>, le deuxième <b>Vice-président</b> (dès 4 joueurs)… l'avant-dernier <b>Vice-trou du cul</b> et le dernier <b>Trou du cul</b>. Chacun marque (nb de joueurs − 1 − sa place) points.</p>
      <p><b>Manche suivante :</b> le Trou du cul donne ses 2 meilleures cartes au Président, qui lui rend ses 2 plus faibles. Dès 4 joueurs, Vice-trou du cul et Vice-président échangent 1 carte de la même façon. Le Trou du cul commence. À la première manche, c'est le détenteur de la dame de cœur.</p>
      <p>Après le nombre de manches choisi, le plus de points gagne.</p>`,
    en: `<p><b>Cards:</b> all 52 cards are dealt. Order from lowest to highest: 3, 4, 5, 6, 7, 8, 9, 10, J, Q, K, A, <b>2</b>.</p>
      <p><b>Tricks:</b> the leader plays 1 to 4 cards of the same rank. Others must play <i>the same number</i> of cards of equal or higher rank, or pass. You may play again later in the trick after passing.</p>
      <p>When everyone else has passed, the last player to play wins the trick and leads again. Playing <b>2</b>s closes the trick at once.</p>
      <p><b>End of round:</b> the first to empty their hand becomes <b>President</b>, the second <b>Vice-president</b> (4+ players)… the second-to-last <b>Vice-scum</b> and the last <b>Scum</b>. Each scores (players − 1 − place) points.</p>
      <p><b>Next round:</b> the Scum gives their 2 best cards to the President, who gives back their 2 worst. With 4+ players, Vice-scum and Vice-president swap 1 card the same way. The Scum leads. In the first round, whoever holds the queen of hearts leads.</p>
      <p>After the chosen number of rounds, most points wins.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><path d="M40 30l10-16 10 12 10-12 10 16z" fill="#fdd835" stroke="#0004" stroke-width="2"/>
    <g stroke="#0004" stroke-width="2"><rect x="30" y="34" width="28" height="40" rx="4" fill="#fff"/><rect x="62" y="34" width="28" height="40" rx="4" fill="#fff"/></g>
    <text x="44" y="62" font-size="18" text-anchor="middle" font-weight="700">2</text><text x="76" y="62" font-size="18" text-anchor="middle" font-weight="700" fill="#d32f2f">2</text></svg>`,
};

export const strings = {
  fr: { ...CARD_STRINGS.fr, play: 'Jouer', pass: 'Passer', passed: 'passe', round: 'Manche {n}/{max}', points: 'Points', trick: 'Pli en cours', empty: 'Nouveau pli : posez 1 à 4 cartes identiques',
    took: '{name} a remporté le pli', gave: 'Échange : vous donnez {out} et recevez {in}', mustPlay: 'Vous devez jouer pour ouvrir le pli', badCards: 'Cartes non jouables',
    pres: 'Président', vice: 'Vice-président', neutre: 'Neutre', vicetrou: 'Vice-trou du cul', trou: 'Trou du cul', cards: '{n} cartes', you: 'vous' },
  en: { ...CARD_STRINGS.en, play: 'Play', pass: 'Pass', passed: 'passed', round: 'Round {n}/{max}', points: 'Points', trick: 'Current trick', empty: 'New trick: play 1 to 4 cards of a kind',
    took: '{name} won the trick', gave: 'Swap: you give {out} and get {in}', mustPlay: 'You must play to lead', badCards: 'Cards not playable',
    pres: 'President', vice: 'Vice-president', neutre: 'Neutral', vicetrou: 'Vice-scum', trou: 'Scum', cards: '{n} cards', you: 'you' },
};

const ORDER = '3456789TJQKA2';
const val = c => ORDER.indexOf(c[0]);
const sortHand = h => h.sort((a, b) => val(a) - val(b) || a.localeCompare(b));

export const title = (place, n) => (place === 0 ? 'pres' : place === n - 1 ? 'trou' : n >= 4 && place === 1 ? 'vice' : n >= 4 && place === n - 2 ? 'vicetrou' : 'neutre');

// Les cartes forment-elles un coup légal sur le pli en cours ?
export function canPlay(s, cards) {
  if (!Array.isArray(cards) || !cards.length || cards.length > 4 || new Set(cards).size !== cards.length) return false;
  if (cards.some(c => c[0] !== cards[0][0])) return false;
  return !s.pile || (cards.length === s.pile.cards.length && val(cards[0]) >= val(s.pile.cards[0]));
}

function startRound(s) {
  const d = shuffle(deck52());
  s.hands = Array.from({ length: s.n }, () => []);
  d.forEach((c, i) => s.hands[i % s.n].push(c));
  s.hands.forEach(sortHand);
  s.swaps = [];
  if (s.order) {
    const swap = (lo, hi, k) => {
      const best = s.hands[lo].slice(-k), worst = s.hands[hi].slice(0, k);
      s.hands[lo] = sortHand([...s.hands[lo].slice(0, -k), ...worst]);
      s.hands[hi] = sortHand([...s.hands[hi].slice(k), ...best]);
      s.swaps.push({ p: lo, out: best, in: worst }, { p: hi, out: worst, in: best });
    };
    swap(s.order.at(-1), s.order[0], 2);
    if (s.n >= 4) swap(s.order.at(-2), s.order[1], 1);
    s.turn = s.order.at(-1);
  } else s.turn = s.hands.findIndex(h => h.includes('QH'));
  s.out = []; s.pile = null; s.passed = []; s.prevPile = null;
}

export function setup(n, { rounds = '5' } = {}) {
  if (!['1', '3', '5', '7'].includes(String(rounds))) throw new Error('badOption');
  const s = { n, round: 1, rounds: Number(rounds), points: Array(n).fill(0), order: null, winner: null };
  startRound(s);
  return s;
}

const isIn = (s, i) => !s.out.includes(i);
const nextIn = (s, from) => { let i = from; do i = (i + 1) % s.n; while (!isIn(s, i)); return i; };

function closeTrick(s) {
  const p = s.pile.p;
  s.prevPile = s.pile; s.pile = null; s.passed = [];
  s.turn = isIn(s, p) ? p : nextIn(s, p);
}

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  const s = structuredClone(state);
  if (mv === 'pass') {
    if (!s.pile) throw new Error('mustPlay');
    s.passed.push(p);
    // Tous les autres joueurs encore en jeu ont passé : le pli revient au dernier qui a joué.
    if ([...Array(s.n).keys()].every(i => !isIn(s, i) || i === s.pile.p || s.passed.includes(i))) closeTrick(s);
    else s.turn = nextIn(s, p);
    return s;
  }
  const cards = mv?.play;
  if (!canPlay(s, cards) || !cards.every(c => s.hands[p].includes(c))) throw new Error('badCards');
  s.hands[p] = s.hands[p].filter(c => !cards.includes(c));
  s.pile = { p, cards }; s.passed = [];
  if (!s.hands[p].length) s.out.push(p);
  const left = [...Array(s.n).keys()].filter(i => isIn(s, i));
  if (left.length === 1) {
    s.out.push(left[0]);
    s.out.forEach((i, place) => (s.points[i] += s.n - 1 - place));
    s.order = s.out;
    if (s.round === s.rounds) { s.winner = s.points.indexOf(Math.max(...s.points)); s.prevPile = s.pile; return s; }
    s.round++;
    startRound(s);
  } else if (cards[0][0] === '2') closeTrick(s);
  else s.turn = nextIn(s, p);
  return s;
}

export function view(s, me) {
  return { ...s, hands: s.hands.map((h, i) => (i === me ? h : h.map(() => 0))), swaps: s.swaps.filter(x => x.p === me) };
}

export function bot(s, p) {
  const h = s.hands[p], groups = {};
  for (const c of h) (groups[c[0]] ??= []).push(c);
  const list = Object.values(groups); // déjà triés du plus faible au plus fort
  if (!s.pile) return { play: list[0].slice(0, 4) };
  const k = s.pile.cards.length;
  const g = list.find(g => g.length >= k && canPlay(s, g.slice(0, k)));
  return g ? { play: g.slice(0, k) } : 'pass';
}

const CSS = CARD_CSS + `
  .pr { display:grid; grid-template-columns:1fr 210px; gap:16px; align-items:start; }
  @media (max-width:700px) { .pr { grid-template-columns:1fr; } }
  .pr-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .pr-box h3 { margin:0 0 8px; }
  .pr-pl { display:flex; align-items:center; gap:8px; padding:6px 8px; border-radius:8px; border-left:5px solid; margin-bottom:4px; flex-wrap:wrap; }
  .pr-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .pr-pl .tag { font-size:.75rem; padding:2px 8px; border-radius:10px; background:#8883; }
  .pr-pl .n { margin-left:auto; font-weight:700; }
  .pr-pile { min-height:104px; display:flex; align-items:center; gap:12px; flex-wrap:wrap; }
  .pr-act { display:flex; gap:10px; margin-top:12px; }
`;

let sel = new Set();

export function render(s, el, { me, play, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const mine = s.turn === me && s.winner == null;
  const hand = s.hands[me] ?? [];
  sel = new Set([...sel].filter(c => hand.includes(c)));
  const place = i => s.out.indexOf(i);
  const badge = i => (place(i) >= 0 ? `🏁 ${t(title(place(i), s.n))}` : s.order ? t(title(s.order.indexOf(i), s.n)) : '');

  const rows = players.map((_, i) => `<div class="pr-pl ${i === s.turn && s.winner == null ? 'turn' : ''}" style="border-color:${colors[i]}">
      ${name(i)}${i === me ? ` (${t('you')})` : ''} ${badge(i) ? `<span class="tag">${badge(i)}</span>` : ''}
      ${s.passed.includes(i) ? `<span class="tag">${t('passed')}</span>` : ''}<span class="n">${t('cards', { n: s.hands[i].length })}</span></div>`).join('');

  const pile = s.pile ?? s.prevPile;
  const pileHTML = pile ? `${pile.cards.map(c => card(c, t, 'big')).join('')}<span>${s.pile ? name(pile.p) : t('took', { name: name(pile.p) })}</span>` : '';
  const swap = s.swaps?.find(x => x.p === me);

  el.innerHTML = `<style>${CSS}</style><div class="pr"><div>
      <div class="pr-box"><h3>${t('trick')}</h3><div class="pr-pile">${pileHTML}</div>
        ${!s.pile && mine ? `<p style="margin:6px 0 0"><b>${t('empty')}</b></p>` : ''}</div>
      <div class="pr-box">
        ${swap && s.round > 1 && !s.out.length ? `<p style="margin-top:0">${t('gave', { out: swap.out.map(c => card(c, t, 'small')).join(' '), in: swap.in.map(c => card(c, t, 'small')).join(' ') })}</p>` : ''}
        <div class="pc-hand">${hand.map(c => `<button data-c="${c}" class="${sel.has(c) ? 'sel' : ''}" ${mine ? '' : 'disabled'}>${card(c, t)}</button>`).join('')}</div>
        ${mine ? `<div class="pr-act"><button class="primary" id="prPlay">${t('play')}</button>${s.pile ? `<button id="prPass">${t('pass')}</button>` : ''}</div>` : ''}</div>
      <div class="pr-box">${rows}</div></div>
    <div class="pr-box"><h3>${t('round', { n: s.round, max: s.rounds })}</h3><p style="margin:0 0 6px">${t('points')}</p>
      ${s.points.map((pt, i) => `<div class="pr-pl" style="border-color:${colors[i]}">${name(i)}<span class="n">${pt}</span></div>`).join('')}</div></div>`;

  const btn = el.querySelector('#prPlay');
  const update = () => btn && (btn.disabled = !canPlay(s, [...sel]));
  el.querySelectorAll('[data-c]').forEach(b => (b.onclick = () => {
    const c = b.dataset.c;
    // Choisir une carte d'une autre valeur repart de zéro : on ne joue que des cartes identiques.
    if (sel.has(c)) sel.delete(c); else { if ([...sel].some(x => x[0] !== c[0])) sel.clear(); sel.add(c); }
    el.querySelectorAll('[data-c]').forEach(x => x.classList.toggle('sel', sel.has(x.dataset.c)));
    update();
  }));
  update();
  if (btn) btn.onclick = () => { play({ play: [...sel] }); sel.clear(); };
  const pass = el.querySelector('#prPass');
  if (pass) pass.onclick = () => play('pass');
}

export const seat = (s, i, t) => (s.out.includes(i) ? `🏁 ${t(title(s.out.indexOf(i), s.n))}` : `🂠 ${s.hands[i].length} · ${s.points[i]} pts`);

Object.assign(strings.fr, { h_play: '{name} pose {cards}', h_pass: '{name} passe', h_out: '{name} a fini : {t}', h_round: '🔄 Manche {n}' });
Object.assign(strings.en, { h_play: '{name} plays {cards}', h_pass: '{name} passes', h_out: '{name} is out: {t}', h_round: '🔄 Round {n}' });
export function describe(b, p, mv, a) {
  if (mv === 'pass') return { k: 'h_pass' };
  const out = [{ k: 'h_play', a: { cards: mv.play } }];
  const order = a.round !== b.round || a.winner != null ? a.order : a.out;
  order.slice(b.out.length).forEach(i => { const k = title(order.indexOf(i), a.n); out.push({ p: i, k: 'h_out', a: { t: { fr: strings.fr[k], en: strings.en[k] } } }); });
  if (a.round !== b.round) out.push({ p: null, k: 'h_round', a: { n: a.round } });
  return out;
}
export const center = (s, { t }) => (s.pile ?? s.prevPile)?.cards.map(c => card(c, t, 'small')).join('') ?? '';
