// Poker Texas Hold'em (jeu traditionnel) : 2 cartes cachées + 5 communes, enchères, pots annexes.
import { deck52, shuffle, card, esc, CARD_CSS, CARD_STRINGS } from './lib/cards.js';

export const meta = {
  id: 'poker',
  name: { fr: 'Poker (Texas Hold\'em)', en: 'Poker (Texas Hold\'em)' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: { fr: 'Le classique : 2 cartes cachées, 5 cartes communes, bluff et jetons.', en: 'The classic: 2 hidden cards, 5 shared cards, bluff and chips.' },
  options: [{ id: 'hands', label: { fr: 'Durée', en: 'Length' }, choices: [
    { id: '20', label: { fr: '20 mains', en: '20 hands' } }, { id: '10', label: { fr: '10 mains', en: '10 hands' } }, { id: '40', label: { fr: '40 mains', en: '40 hands' } }] }],
  rules: {
    fr: `<p>Chacun commence avec 1000 jetons. Le bouton (D) tourne à chaque main ; les deux joueurs suivants posent la petite et la grosse blinde (10/20, doublées toutes les 5 mains).</p>
      <p><b>Déroulement :</b> 2 cartes cachées chacun, puis un tour d'enchères ; le flop (3 cartes communes), enchères ; le turn (1 carte), enchères ; la river (1 carte), enchères.</p>
      <p><b>À votre tour :</b> se coucher, suivre (ou parler s'il n'y a rien à payer) ou relancer (au moins du montant de la dernière relance). On peut miser tous ses jetons (tapis) : les pots annexes sont gérés.</p>
      <p><b>Abattage :</b> chacun fait la meilleure combinaison de 5 cartes parmi ses 2 cartes et les 5 communes. Ordre : carte haute, paire, double paire, brelan, quinte, couleur, full, carré, quinte flush.</p>
      <p>Un joueur sans jetons est éliminé. La partie s'arrête quand il ne reste qu'un joueur ou après le nombre de mains choisi : le plus de jetons gagne.</p>`,
    en: `<p>Everyone starts with 1000 chips. The button (D) moves each hand; the next two players post the small and big blinds (10/20, doubled every 5 hands).</p>
      <p><b>Flow:</b> 2 hidden cards each, then a betting round; the flop (3 shared cards), betting; the turn (1 card), betting; the river (1 card), betting.</p>
      <p><b>On your turn:</b> fold, call (or check if there's nothing to pay) or raise (at least the size of the last raise). You can go all-in: side pots are handled.</p>
      <p><b>Showdown:</b> each player makes the best 5-card hand from their 2 cards and the 5 shared ones. Ranking: high card, pair, two pair, three of a kind, straight, flush, full house, four of a kind, straight flush.</p>
      <p>A player with no chips is out. The game ends when one player remains or after the chosen number of hands: most chips wins.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><ellipse cx="60" cy="44" rx="54" ry="30" fill="#2e7d32" stroke="#6d4c41" stroke-width="5"/>
    <rect x="36" y="22" width="22" height="32" rx="3" fill="#fff"/><rect x="62" y="22" width="22" height="32" rx="3" fill="#fff"/>
    <text x="47" y="44" font-size="14" text-anchor="middle" font-weight="700">A</text><text x="73" y="44" font-size="14" text-anchor="middle" font-weight="700" fill="#d32f2f">A</text>
    <circle cx="96" cy="52" r="9" fill="#e53935" stroke="#fff" stroke-width="3" stroke-dasharray="4 3"/></svg>`,
};

const HANDS = { fr: ['Carte haute', 'Paire', 'Double paire', 'Brelan', 'Quinte', 'Couleur', 'Full', 'Carré', 'Quinte flush'],
  en: ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'] };

export const strings = {
  fr: { ...CARD_STRINGS.fr, lang: 'fr', fold: 'Se coucher', check: 'Parler', call: 'Suivre {n}', raise: 'Relancer à {n}', allin: 'Tapis', pot: 'Pot', hand: 'Main {n}/{max}', blinds: 'Blindes {s}/{b}',
    folded: 'couché', allinTag: 'tapis', out: 'éliminé', lastHand: 'Main précédente', wins: '{name} gagne {n} avec {h}', winsFold: '{name} gagne {n} (tous les autres se sont couchés)',
    yourTurn: 'À vous', turnOf: 'Au tour de {name}', badRaise: 'Relance invalide', you: 'vous', board: 'Cartes communes',
    h_fold: '{name} se couche', h_check: '{name} parle', h_call: '{name} suit ({n})', h_raise: '{name} relance à {n}', h_allin: '{name} fait tapis ({n})', h_show: '{name} montre {cards} : {h}', h_win: '🏆 {name} remporte {n}', h_street: '🃏 {s} : {cards}', h_hand: '🔄 Main {n}',
    flop: 'Flop', turn: 'Turn', river: 'River' },
  en: { ...CARD_STRINGS.en, lang: 'en', fold: 'Fold', check: 'Check', call: 'Call {n}', raise: 'Raise to {n}', allin: 'All-in', pot: 'Pot', hand: 'Hand {n}/{max}', blinds: 'Blinds {s}/{b}',
    folded: 'folded', allinTag: 'all-in', out: 'out', lastHand: 'Previous hand', wins: '{name} wins {n} with {h}', winsFold: '{name} wins {n} (everyone else folded)',
    yourTurn: 'Your turn', turnOf: "{name}'s turn", badRaise: 'Invalid raise', you: 'you', board: 'Board',
    h_fold: '{name} folds', h_check: '{name} checks', h_call: '{name} calls ({n})', h_raise: '{name} raises to {n}', h_allin: '{name} goes all-in ({n})', h_show: '{name} shows {cards}: {h}', h_win: '🏆 {name} wins {n}', h_street: '🃏 {s}: {cards}', h_hand: '🔄 Hand {n}',
    flop: 'Flop', turn: 'Turn', river: 'River' },
};

// ---------- Évaluation : meilleure main de 5 parmi 7, comparée comme un tableau [catégorie, départages…] ----------
const V = '23456789TJQKA';
function straightHigh(vals) { // vals : valeurs distinctes, décroissantes
  const v = vals.includes(12) ? [...vals, -1] : vals; // l'As compte aussi comme 1 (quinte A-5)
  for (let i = 0; i + 4 < v.length; i++) if (v[i] - v[i + 4] === 4) return v[i];
  return null;
}
export function rank7(cards) {
  const vals = cards.map(c => V.indexOf(c[0])).sort((a, b) => b - a);
  const count = {};
  vals.forEach(v => (count[v] = (count[v] ?? 0) + 1));
  const groups = Object.entries(count).map(([v, n]) => [n, +v]).sort((a, b) => b[0] - a[0] || b[1] - a[1]);
  const suit = [...'SHDC'].find(s => cards.filter(c => c[1] === s).length >= 5);
  const distinct = [...new Set(vals)];
  if (suit) {
    const fv = cards.filter(c => c[1] === suit).map(c => V.indexOf(c[0])).sort((a, b) => b - a);
    const sf = straightHigh(fv);
    if (sf != null) return [8, sf];
  }
  const kick = (excl, k) => distinct.filter(v => !excl.includes(v)).slice(0, k);
  if (groups[0][0] === 4) return [7, groups[0][1], ...kick([groups[0][1]], 1)];
  if (groups[0][0] === 3 && groups[1]?.[0] >= 2) return [6, groups[0][1], groups[1][1]];
  if (suit) return [5, ...cards.filter(c => c[1] === suit).map(c => V.indexOf(c[0])).sort((a, b) => b - a).slice(0, 5)];
  const st = straightHigh(distinct);
  if (st != null) return [4, st];
  if (groups[0][0] === 3) return [3, groups[0][1], ...kick([groups[0][1]], 2)];
  if (groups[0][0] === 2 && groups[1]?.[0] === 2) return [2, groups[0][1], groups[1][1], ...kick([groups[0][1], groups[1][1]], 1)];
  if (groups[0][0] === 2) return [1, groups[0][1], ...kick([groups[0][1]], 3)];
  return [0, ...distinct.slice(0, 5)];
}
export const cmp = (a, b) => { for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? -2) !== (b[i] ?? -2)) return (a[i] ?? -2) - (b[i] ?? -2); return 0; };

// ---------- Règles ----------
const say = (s, e) => s.log.push({ id: ++s.seq, ...e });
const inHand = (s, i) => !s.folded[i];
const canAct = (s, i) => !s.folded[i] && s.chips[i] > 0;
const nextFrom = (s, i, ok) => { for (let k = 1; k <= s.n; k++) { const j = (i + k) % s.n; if (ok(j)) return j; } return null; };

function post(s, p, amt) {
  const a = Math.min(amt, s.chips[p]);
  s.chips[p] -= a; s.bets[p] += a; s.total[p] += a;
}

function finish(s) { s.phase = 'done'; s.winner = s.chips.indexOf(Math.max(...s.chips)); }

function deal(s) {
  const alive = s.chips.map(c => c > 0);
  if (alive.filter(Boolean).length <= 1 || s.hand > s.hands) return finish(s);
  s.deck = shuffle(deck52());
  s.hole = s.chips.map((c, i) => (alive[i] ? [s.deck.pop(), s.deck.pop()] : []));
  s.board = []; s.street = 0; s.folded = alive.map(a => !a);
  s.bets = Array(s.n).fill(0); s.total = Array(s.n).fill(0);
  s.dealer = s.hand === 1 && alive[0] ? 0 : nextFrom(s, s.dealer, i => alive[i]);
  s.bb = 20 * 2 ** Math.floor((s.hand - 1) / 5);
  const heads = alive.filter(Boolean).length === 2;
  s.sbP = heads ? s.dealer : nextFrom(s, s.dealer, i => alive[i]);
  s.bbP = nextFrom(s, s.sbP, i => alive[i]);
  post(s, s.sbP, s.bb / 2); post(s, s.bbP, s.bb);
  s.current = s.bb; s.minRaise = s.bb; s.acted = Array(s.n).fill(false);
  say(s, { k: 'hand', n: s.hand });
  s.turn = nextFrom(s, s.bbP, i => canAct(s, i)) ?? s.bbP;
  settle(s);
}

export function setup(n, { hands = '20' } = {}) {
  if (!['10', '20', '40'].includes(String(hands))) throw new Error('badOption');
  const s = { n, chips: Array(n).fill(1000), hand: 1, hands: Number(hands), dealer: 0, log: [], seq: 0, show: null, phase: 'play', winner: null };
  deal(s);
  return s;
}

// Distribue le pot (avec pots annexes) entre les meilleures mains encore en jeu.
function showdown(s) {
  const live = [...Array(s.n).keys()].filter(i => inHand(s, i));
  const ranks = live.map(i => rank7([...s.hole[i], ...s.board]));
  const won = Array(s.n).fill(0);
  if (live.length === 1) won[live[0]] = s.total.reduce((a, b) => a + b, 0);
  else {
    const levels = [...new Set(live.map(i => s.total[i]))].sort((a, b) => a - b);
    let prev = 0;
    for (const L of levels) {
      const pot = s.total.reduce((a, t) => a + Math.max(0, Math.min(t, L) - prev), 0);
      const elig = live.filter(i => s.total[i] >= L);
      const best = elig.reduce((a, i) => (cmp(ranks[live.indexOf(i)], ranks[live.indexOf(a)]) > 0 ? i : a));
      const winners = elig.filter(i => cmp(ranks[live.indexOf(i)], ranks[live.indexOf(best)]) === 0);
      winners.forEach((i, k) => (won[i] += Math.floor(pot / winners.length) + (k < pot % winners.length ? 1 : 0)));
      prev = L;
    }
    // Jetons misés au-delà du plus gros tapis encore en jeu : rendus aux couchés qui les ont misés (cas rare).
    s.total.forEach((t, i) => { if (t > levels.at(-1)) won[i] += t - levels.at(-1); });
  }
  won.forEach((w, i) => (s.chips[i] += w));
  s.show = { board: s.board, folds: live.length === 1, players: live.map((i, k) => ({ p: i, cards: s.hole[i], cat: ranks[k][0], won: won[i] })) };
  if (live.length > 1) live.forEach((i, k) => say(s, { k: 'show', p: i, cards: s.hole[i], cat: ranks[k][0] }));
  won.forEach((w, i) => w > 0 && say(s, { k: 'win', p: i, n: w }));
  s.hand++;
  deal(s);
}

// Après une action : fin de main, de tour d'enchères, ou joueur suivant.
function settle(s) {
  if (s.phase === 'done') return;
  if ([...Array(s.n).keys()].filter(i => inHand(s, i)).length === 1) return showdown(s);
  const actors = [...Array(s.n).keys()].filter(i => canAct(s, i));
  const pending = actors.filter(i => !s.acted[i] || s.bets[i] < s.current);
  if (pending.length && !(actors.length === 1 && s.bets[actors[0]] >= s.current)) {
    if (!pending.includes(s.turn)) s.turn = nextFrom(s, s.turn, i => pending.includes(i));
    return;
  }
  // Tour d'enchères terminé.
  if (s.street === 3 || actors.length <= 1) {
    while (s.board.length < 5) s.board.push(s.deck.pop());
    return showdown(s);
  }
  s.street++;
  const add = s.street === 1 ? 3 : 1;
  for (let k = 0; k < add; k++) s.board.push(s.deck.pop());
  say(s, { k: 'street', street: ['flop', 'turn', 'river'][s.street - 1], cards: s.board.slice(-add) });
  s.bets = Array(s.n).fill(0); s.current = 0; s.minRaise = s.bb; s.acted = Array(s.n).fill(false);
  s.turn = nextFrom(s, s.dealer, i => canAct(s, i));
  settle(s);
}

export function move(state, p, mv) {
  if (p !== state.turn || state.phase === 'done') throw new Error('notYourTurn');
  const s = structuredClone(state);
  const toCall = s.current - s.bets[p];
  if (mv === 'fold') { s.folded[p] = true; say(s, { k: 'fold', p }); }
  else if (mv === 'call') {
    const n = Math.min(toCall, s.chips[p]);
    post(s, p, n);
    say(s, { k: n === 0 ? 'check' : s.chips[p] === 0 ? 'allin' : 'call', p, n: s.bets[p] });
  } else if (Number.isInteger(mv?.raise)) {
    const to = mv.raise, max = s.bets[p] + s.chips[p];
    if (to <= s.current || to > max || (to - s.current < s.minRaise && to !== max)) throw new Error('badRaise');
    if (to - s.current >= s.minRaise) s.minRaise = to - s.current;
    post(s, p, to - s.bets[p]);
    s.current = to;
    s.acted = s.acted.map(() => false);
    say(s, { k: s.chips[p] === 0 ? 'allin' : 'raise', p, n: to });
  } else throw new Error('badMove');
  s.acted[p] = true;
  settle(s);
  return s;
}

export const view = (s, me) => ({ ...s, deck: [], hole: s.hole.map((h, i) => (i === me ? h : h.map(() => 0))) });

export function bot(s, p) {
  const toCall = s.current - s.bets[p], h = s.hole[p];
  const strength = s.board.length ? rank7([...h, ...s.board])[0]
    : h[0][0] === h[1][0] ? 2 : V.indexOf(h[0][0]) + V.indexOf(h[1][0]) >= 18 ? 1 : 0;
  const r = Math.random();
  if (strength >= 2 && r < 0.6 && s.chips[p] > toCall) {
    const to = Math.min(s.current + Math.max(s.minRaise, s.bb * 2), s.bets[p] + s.chips[p]);
    if (to > s.current && (to - s.current >= s.minRaise || to === s.bets[p] + s.chips[p])) return { raise: to };
  }
  if (toCall === 0 || strength >= 1 || toCall <= s.chips[p] * 0.08 || r < 0.15) return 'call';
  return 'fold';
}

const pot = s => s.total.reduce((a, b) => a + b, 0);

export function status(s, { me, t, players, colors }) {
  const who = s.turn === me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: `<span style="color:${colors[s.turn]}">●</span> ${esc(players[s.turn]?.name ?? '?')}` });
  return `${t('hand', { n: s.hand, max: s.hands })} — ${t('blinds', { s: s.bb / 2, b: s.bb })} — ${who}`;
}

export const seat = (s, i, t) => `🪙 ${s.chips[i]}${s.bets?.[i] ? ` · ${s.bets[i]}` : ''}${s.chips[i] === 0 && !s.total?.[i] ? ' · ' + t('out') : s.folded?.[i] ? ' · ' + t('folded') : ''}${i === s.dealer ? ' Ⓓ' : ''}`;
export const center = (s, { t }) => `${s.board.map(c => card(c, t, 'small')).join('')}<span>🪙 ${pot(s)}</span>`;

export function describe(b, p, mv, a) {
  return a.log.filter(e => e.id > b.seq).map(e => ({ p: e.p ?? null, k: 'h_' + e.k, a: {
    n: e.n, cards: e.cards, s: e.street && { fr: strings.fr[e.street], en: strings.en[e.street] },
    h: e.cat != null ? { fr: HANDS.fr[e.cat], en: HANDS.en[e.cat] } : undefined } }));
}

const CSS = CARD_CSS + `
  .pk { display:grid; grid-template-columns:minmax(0,1fr) 250px; gap:14px; align-items:start; }
  @media (max-width:760px) { .pk { grid-template-columns:1fr; } }
  .pk-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .pk-box h3 { margin:0 0 8px; font-size:1rem; }
  .pk-felt { background:radial-gradient(#388e3c,#1b5e20); border-radius:80px; padding:18px; color:#fff; text-align:center; box-shadow:inset 0 0 0 6px #6d4c41; }
  .pk-row { display:flex; gap:6px; justify-content:center; flex-wrap:wrap; min-height:100px; align-items:center; }
  .pk-pot { font-size:1.4rem; font-weight:800; margin-top:8px; }
  .pk-mine { display:flex; gap:8px; justify-content:center; margin:14px 0 6px; }
  .pk-act { display:flex; gap:8px; flex-wrap:wrap; align-items:center; justify-content:center; }
  .pk-act input { flex:1 1 140px; accent-color:var(--accent); padding:0; }
  .pk-pl { display:flex; align-items:center; gap:6px; padding:6px; border-radius:8px; border-left:5px solid; margin-bottom:4px; flex-wrap:wrap; }
  .pk-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .pk-pl.fold { opacity:.45; }
  .pk-pl b { margin-left:auto; }
  .pk-tag { font-size:.75rem; padding:1px 7px; border-radius:10px; background:#8883; }
  .pk-chip { display:inline-block; width:16px; height:16px; border-radius:50%; border:3px dashed #fff; background:#e53935; vertical-align:middle; animation:pk-chip .5s ease-out; }
  @keyframes pk-chip { 0% { transform:translateY(-30px) scale(.4); opacity:0 } 100% { transform:none; opacity:1 } }
`;

let seen = { hand: null, n: 0 }, raiseVal = null;

export function render(s, el, { me, play, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const mine = s.turn === me && s.phase !== 'done';
  const shown = s.hand === seen.hand ? seen.n : 0; // cartes communes déjà vues : seules les nouvelles s'animent
  seen = { hand: s.hand, n: s.board.length };
  const toCall = s.current - (s.bets[me] ?? 0), max = (s.bets[me] ?? 0) + (s.chips[me] ?? 0);
  const minTo = Math.min(s.current + s.minRaise, max);
  raiseVal = Math.max(minTo, Math.min(raiseVal ?? minTo, max));

  const act = mine ? `<div class="pk-act"><button data-mv="fold">${t('fold')}</button>
      <button class="primary" data-mv="call">${toCall > 0 ? t('call', { n: Math.min(toCall, s.chips[me]) }) : t('check')}</button>
      ${max > s.current ? `<input type="range" id="pkR" min="${minTo}" max="${max}" step="1" value="${raiseVal}"><button id="pkRaise"></button>` : ''}</div>` : '';

  const S = s.show;
  const last = S ? `<div class="pk-box"><h3>${t('lastHand')}</h3>${S.players.map(x => `<div style="margin:4px 0">${name(x.p)} ${S.folds ? '' : x.cards.map(c => card(c, t, 'small')).join('')}
      ${x.won ? `→ <b>${S.folds ? t('winsFold', { name: '', n: x.won }) : t('wins', { name: '', n: x.won, h: HANDS[t('lang') === 'en' ? 'en' : 'fr'][x.cat] })}</b>` : ''}</div>`).join('')}</div>` : '';

  el.innerHTML = `<style>${CSS}</style><div class="pk"><div>
      <div class="pk-felt"><div class="pk-row">${s.board.map((c, k) => card(c, t, `big ${k >= shown ? 'new' : ''}`)).join('') || '🂠 🂠 🂠'}</div>
        <div class="pk-pot">${t('pot')} : ${pot(s)} <span class="pk-chip"></span></div></div>
      <div class="pk-mine">${(s.hole[me] ?? []).map(c => card(c, t, 'big')).join('')}</div>
      ${act}${last}</div>
    <div class="pk-box">${players.map((_, i) => `<div class="pk-pl ${i === s.turn && s.phase !== 'done' ? 'turn' : ''} ${s.folded[i] ? 'fold' : ''}" style="border-color:${colors[i]}">
      ${name(i)}${i === me ? ` (${t('you')})` : ''} ${i === s.dealer ? '<span class="pk-tag">D</span>' : ''}${s.chips[i] === 0 && s.total[i] ? `<span class="pk-tag">${t('allinTag')}</span>` : ''}
      <b>🪙 ${s.chips[i]}</b>${s.bets[i] ? `<span style="width:100%;text-align:right">➜ ${s.bets[i]}</span>` : ''}</div>`).join('')}</div></div>`;

  el.querySelectorAll('[data-mv]').forEach(b => (b.onclick = () => play(b.dataset.mv)));
  const r = el.querySelector('#pkR'), rb = el.querySelector('#pkRaise');
  if (r) {
    const upd = () => { raiseVal = +r.value; rb.textContent = raiseVal === max ? `${t('allin')} (${max})` : t('raise', { n: raiseVal }); };
    r.oninput = upd; upd();
    rb.onclick = () => { play({ raise: raiseVal }); raiseVal = null; };
  }
}
