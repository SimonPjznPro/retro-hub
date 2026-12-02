// Blackjack (jeu traditionnel) : tous contre la banque, approchez 21 sans dépasser.
import { deck52, shuffle, card, esc, CARD_CSS, CARD_STRINGS } from './lib/cards.js';

export const meta = {
  id: 'blackjack',
  name: { fr: 'Blackjack', en: 'Blackjack' },
  bgg: null,
  minPlayers: 1,
  maxPlayers: 10,
  summary: { fr: 'Tous contre la banque : approchez 21 sans le dépasser.', en: 'Everyone against the dealer: get close to 21 without going over.' },
  options: [{ id: 'rounds', label: { fr: 'Durée', en: 'Length' }, choices: [
    { id: '10', label: { fr: '10 manches', en: '10 rounds' } }, { id: '5', label: { fr: '5 manches', en: '5 rounds' } }, { id: '20', label: { fr: '20 manches', en: '20 rounds' } }] }],
  rules: {
    fr: `<p>Chacun commence avec 1000 jetons et joue contre la banque (l'ordinateur).</p>
      <p><b>Mise :</b> au début de chaque manche, tout le monde mise en même temps (10 minimum).</p>
      <p><b>Valeurs :</b> 2 à 10 = leur valeur, figures = 10, As = 1 ou 11.</p>
      <p><b>À votre tour :</b> <i>Carte</i> (en prendre une), <i>Rester</i>, ou <i>Doubler</i> (sur vos 2 premières cartes : double la mise, une seule carte de plus). Au-delà de 21, vous perdez.</p>
      <p><b>Banque :</b> elle tire jusqu'à 17 au moins. Gagner rapporte 1 fois la mise ; un <b>Blackjack</b> (As + figure ou 10 d'entrée) rapporte 1,5 fois ; égalité = mise rendue.</p>
      <p>Après le nombre de manches choisi (ou si tout le monde est ruiné), le plus de jetons gagne.</p>`,
    en: `<p>Everyone starts with 1000 chips and plays against the dealer (the computer).</p>
      <p><b>Bet:</b> at the start of each round, everyone bets at the same time (10 minimum).</p>
      <p><b>Values:</b> 2 to 10 = face value, face cards = 10, Ace = 1 or 11.</p>
      <p><b>On your turn:</b> <i>Hit</i> (take a card), <i>Stand</i>, or <i>Double</i> (on your first 2 cards: double the bet, exactly one more card). Over 21, you lose.</p>
      <p><b>Dealer:</b> draws until at least 17. A win pays 1× the bet; a <b>Blackjack</b> (Ace + 10-value card dealt) pays 1.5×; a tie returns the bet.</p>
      <p>After the chosen number of rounds (or if everyone is broke), most chips wins.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><g stroke="#0004" stroke-width="2"><rect x="30" y="14" width="34" height="50" rx="5" fill="#fff" transform="rotate(-10 47 39)"/>
    <rect x="56" y="14" width="34" height="50" rx="5" fill="#fff" transform="rotate(8 73 39)"/></g>
    <text x="46" y="46" font-size="22" font-weight="800" text-anchor="middle" transform="rotate(-10 47 39)">A</text>
    <text x="74" y="46" font-size="22" font-weight="800" text-anchor="middle" fill="#d32f2f" transform="rotate(8 73 39)">K</text>
    <text x="60" y="78" font-size="12" font-weight="900" text-anchor="middle" fill="#2e7d32">21</text></svg>`,
};

export const strings = {
  fr: { ...CARD_STRINGS.fr, lang: 'fr', bet: 'Miser {n}', hit: 'Carte', stand: 'Rester', double: 'Doubler', dealer: 'Banque', round: 'Manche {n}/{max}', betting: 'Faites vos mises !',
    waitBets: 'En attente des mises…', yourTurn: 'À vous', turnOf: 'Au tour de {name}', bust: 'Sauté !', bj: 'Blackjack !', win: '+{n}', lose: '−{n}', push: 'Égalité', you: 'vous', badBet: 'Mise invalide',
    h_bet: '{name} a misé', h_hit: '{name} tire {cards} ({n})', h_stand: '{name} reste à {n}', h_double: '{name} double et tire {cards} ({n})', h_dealer: '🏦 La banque a {cards} ({n})',
    h_res: '{name} : {r}', r_win: 'gagne {n}', r_bj: 'Blackjack ! gagne {n}', r_lose: 'perd {n}', r_push: 'égalité', h_round: '🔄 Manche {n}' },
  en: { ...CARD_STRINGS.en, lang: 'en', bet: 'Bet {n}', hit: 'Hit', stand: 'Stand', double: 'Double', dealer: 'Dealer', round: 'Round {n}/{max}', betting: 'Place your bets!',
    waitBets: 'Waiting for bets…', yourTurn: 'Your turn', turnOf: "{name}'s turn", bust: 'Bust!', bj: 'Blackjack!', win: '+{n}', lose: '−{n}', push: 'Push', you: 'you', badBet: 'Invalid bet',
    h_bet: '{name} placed a bet', h_hit: '{name} hits {cards} ({n})', h_stand: '{name} stands on {n}', h_double: '{name} doubles and draws {cards} ({n})', h_dealer: '🏦 Dealer has {cards} ({n})',
    h_res: '{name}: {r}', r_win: 'wins {n}', r_bj: 'Blackjack! wins {n}', r_lose: 'loses {n}', r_push: 'push', h_round: '🔄 Round {n}' },
};

export function total(cards) {
  let t = 0, aces = 0;
  for (const c of cards) { const r = c[0]; t += r === 'A' ? 11 : 'TJQK'.includes(r) ? 10 : +r; if (r === 'A') aces++; }
  while (t > 21 && aces--) t -= 10;
  return t;
}
const isBJ = h => h.length === 2 && total(h) === 21;

function newRound(s) {
  if (s.round > s.rounds || s.chips.every(c => c < 10)) { s.phase = 'done'; s.winner = s.chips.indexOf(Math.max(...s.chips)); return; }
  s.phase = 'bet';
  s.bets = s.chips.map(c => (c < 10 ? 0 : null)); // ruinés : ne jouent plus
  s.hands = s.chips.map(() => []); s.dealer = []; s.done = s.chips.map(() => false);
}

export function setup(n, { rounds = '10' } = {}) {
  if (!['5', '10', '20'].includes(String(rounds))) throw new Error('badOption');
  const s = { n, chips: Array(n).fill(1000), round: 1, rounds: Number(rounds), turn: 0, deck: [], result: null, winner: null };
  newRound(s);
  return s;
}

const draw = s => s.deck.pop();
const playing = s => [...Array(s.n).keys()].filter(i => s.bets[i] > 0 && !s.done[i]);

// Joueur suivant ; si plus personne, la banque joue puis on paie.
function next(s) {
  const left = playing(s);
  if (left.length) { s.turn = left.find(i => i > s.turn) ?? left[0]; return; }
  while (total(s.dealer) < 17) s.dealer.push(draw(s));
  const d = total(s.dealer), dBJ = isBJ(s.dealer);
  s.result = s.hands.map((h, i) => {
    if (!s.bets[i]) return null;
    const t = total(h), bet = s.bets[i];
    let r, n;
    if (t > 21) [r, n] = ['lose', bet];
    else if (isBJ(h) && !dBJ) [r, n] = ['bj', Math.floor(bet * 1.5)];
    else if (dBJ && !isBJ(h)) [r, n] = ['lose', bet];
    else if (d > 21 || t > d) [r, n] = ['win', bet];
    else if (t === d) [r, n] = ['push', 0];
    else [r, n] = ['lose', bet];
    s.chips[i] += r === 'lose' ? -n : r === 'push' ? 0 : n;
    return { r, n, cards: h, t };
  });
  s.last = { dealer: s.dealer, total: d, result: s.result, bets: s.bets };
  s.round++;
  newRound(s);
}

function deal(s) {
  s.deck = shuffle([...deck52(), ...deck52(), ...deck52(), ...deck52()]);
  s.phase = 'play';
  s.hands = s.bets.map(b => (b ? [draw(s), draw(s)] : []));
  s.dealer = [draw(s), draw(s)];
  s.done = s.hands.map(h => !h.length || isBJ(h)); // un Blackjack d'entrée n'a rien à jouer
  s.turn = -1;
  next(s);
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (s.phase === 'bet') {
    if (s.bets[p] != null) throw new Error('notYourTurn');
    if (!Number.isInteger(mv?.bet) || mv.bet < 10 || mv.bet > s.chips[p]) throw new Error('badBet');
    s.bets[p] = mv.bet;
    if (s.bets.every(b => b != null)) deal(s);
    return s;
  }
  if (s.phase !== 'play' || p !== s.turn) throw new Error('notYourTurn');
  const h = s.hands[p];
  if (mv === 'hit') { h.push(draw(s)); if (total(h) >= 21) s.done[p] = true; }
  else if (mv === 'stand') s.done[p] = true;
  else if (mv === 'double') {
    if (h.length !== 2 || s.chips[p] < s.bets[p] * 2) throw new Error('badMove');
    s.bets[p] *= 2; h.push(draw(s)); s.done[p] = true;
  } else throw new Error('badMove');
  if (s.done[p]) next(s);
  return s;
}

export const waitingFor = s => (s.phase === 'bet' ? s.bets.flatMap((b, i) => (b == null ? [i] : [])) : [s.turn]);

// La carte cachée de la banque et la pioche restent secrètes ; les mises aussi tant que tout le monde n'a pas misé.
export const view = (s, me) => ({ ...s, deck: [], dealer: s.phase === 'play' ? [s.dealer[0], 0] : s.dealer,
  bets: s.phase === 'bet' ? s.bets.map((b, i) => (i === me || b == null || b === 0 ? b : 'hidden')) : s.bets });

export function bot(s, p) {
  if (s.phase === 'bet') return { bet: Math.max(10, Math.min(s.chips[p], 10 * Math.round((s.chips[p] * 0.05) / 10))) };
  const t = total(s.hands[p]), up = total([s.dealer[0]]);
  if (s.hands[p].length === 2 && (t === 10 || t === 11) && s.chips[p] >= s.bets[p] * 2) return 'double';
  return t < 12 || (t < 17 && (up >= 7 || up === 11)) ? 'hit' : 'stand';
}

export function status(s, { me, t, players, colors }) {
  const head = t('round', { n: s.round, max: s.rounds }) + ' — ';
  if (s.phase === 'bet') return head + (s.bets[me] == null ? `<b>${t('betting')}</b>` : t('waitBets'));
  return head + (s.turn === me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: `<span style="color:${colors[s.turn]}">●</span> ${esc(players[s.turn]?.name ?? '?')}` }));
}

export const seat = (s, i) => `🪙 ${s.chips[i]}${s.hands?.[i]?.length ? ` · ${total(s.hands[i])}` : ''}`;
export const center = (s, { t }) => s.dealer.map(c => card(c, t, 'small')).join('') + (s.phase === 'play' ? '' : s.dealer.length ? ` ${total(s.dealer)}` : '');

export function describe(b, p, mv, a) {
  if (b.phase === 'bet') return { k: 'h_bet' }; // montant secret tant que tout le monde n'a pas misé
  const h = (a.round !== b.round ? a.last.result[p].cards : a.hands[p]);
  const out = mv === 'stand' ? [{ k: 'h_stand', a: { n: total(h) } }] : [{ k: mv === 'double' ? 'h_double' : 'h_hit', a: { cards: [h.at(-1)], n: total(h) } }];
  if (a.round !== b.round) {
    out.push({ p: null, k: 'h_dealer', a: { cards: a.last.dealer, n: a.last.total } });
    a.last.result.forEach((r, i) => r && out.push({ p: i, k: 'h_res', a: { r: { fr: strings.fr['r_' + r.r].replace('{n}', r.n), en: strings.en['r_' + r.r].replace('{n}', r.n) } } }));
    if (a.phase !== 'done') out.push({ p: null, k: 'h_round', a: { n: a.round } });
  }
  return out;
}

const CSS = CARD_CSS + `
  .bj { display:grid; grid-template-columns:minmax(0,1fr) 250px; gap:14px; align-items:start; }
  @media (max-width:760px) { .bj { grid-template-columns:1fr; } }
  .bj-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .bj-felt { background:radial-gradient(#388e3c,#1b5e20); border-radius:24px; padding:16px; color:#fff; box-shadow:inset 0 0 0 6px #6d4c41; }
  .bj-felt h3 { margin:0 0 6px; }
  .bj-hand { display:flex; gap:6px; align-items:center; flex-wrap:wrap; min-height:104px; }
  .bj-tot { font-size:1.6rem; font-weight:800; margin-left:8px; }
  .bj-act { display:flex; gap:8px; flex-wrap:wrap; margin-top:12px; align-items:center; }
  .bj-act input { flex:1 1 160px; accent-color:var(--accent); padding:0; }
  .bj-pl { padding:6px; border-radius:8px; border-left:5px solid; margin-bottom:6px; }
  .bj-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .bj-pl .row2 { display:flex; gap:3px; align-items:center; flex-wrap:wrap; margin-top:4px; }
  .bj-res { font-weight:800; } .bj-res.win, .bj-res.bj { color:#43a047; } .bj-res.lose { color:#e53935; }
`;

let seen = {}, betVal = null;

export function render(s, el, { me, play, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const key = (who, k) => `${s.round}:${who}:${k}`;
  const show = (who, cards, size) => cards.map((c, k) => { const isNew = !seen[key(who, k)]; return card(c, t, `${size} ${isNew ? 'new' : ''}`); }).join('');
  const L = s.last;
  // Pendant les mises, on montre encore le résultat de la manche précédente.
  const dealer = s.phase === 'bet' && L ? L.dealer : s.dealer;
  const handOf = i => (s.phase === 'bet' && L ? L.result[i]?.cards ?? [] : s.hands[i]);
  const res = i => (s.phase === 'bet' && L?.result[i] ? L.result[i] : null);

  let act = '';
  if (s.phase === 'bet' && s.bets[me] == null && s.chips[me] >= 10) {
    betVal = Math.max(10, Math.min(betVal ?? 50, s.chips[me]));
    act = `<div class="bj-act"><input type="range" id="bjBet" min="10" max="${s.chips[me]}" step="10" value="${betVal}"><button class="primary" id="bjBetBtn"></button></div>`;
  } else if (s.phase === 'play' && s.turn === me) {
    act = `<div class="bj-act"><button class="primary" data-mv="hit">🃏 ${t('hit')}</button><button data-mv="stand">✋ ${t('stand')}</button>
      ${s.hands[me].length === 2 && s.chips[me] >= s.bets[me] * 2 ? `<button data-mv="double">✖2 ${t('double')}</button>` : ''}</div>`;
  }
  const resTxt = r => (r ? `<span class="bj-res ${r.r}">${r.r === 'push' ? t('push') : r.r === 'lose' ? t('lose', { n: r.n }) : (r.r === 'bj' ? t('bj') + ' ' : '') + t('win', { n: r.n })}</span>` : '');
  const tot = h => (h.length && !h.includes(0) ? total(h) : '');

  el.innerHTML = `<style>${CSS}</style><div class="bj"><div>
      <div class="bj-felt"><h3>🏦 ${t('dealer')}</h3><div class="bj-hand">${show('d', dealer, 'big')}<span class="bj-tot">${tot(dealer)}</span></div>
        <h3 style="margin-top:12px">${name(me)}</h3><div class="bj-hand">${show(me, handOf(me) ?? [], 'big')}<span class="bj-tot">${tot(handOf(me) ?? [])}${total(handOf(me) ?? []) > 21 ? ' 💥 ' + t('bust') : ''}</span> ${resTxt(res(me))}</div>
      </div>${act}</div>
    <div class="bj-box">${players.map((_, i) => `<div class="bj-pl ${i === s.turn && s.phase === 'play' ? 'turn' : ''}" style="border-color:${colors[i]}">
      ${name(i)}${i === me ? ` (${t('you')})` : ''} — 🪙 ${s.chips[i]}${typeof s.bets[i] === 'number' && s.bets[i] ? ` · ➜ ${s.bets[i]}` : s.bets[i] === 'hidden' ? ' · ✔' : ''}
      <div class="row2">${(handOf(i) ?? []).map(c => card(c, t, 'small')).join('')} ${tot(handOf(i) ?? [])} ${resTxt(res(i))}</div></div>`).join('')}</div></div>`;

  seen = {};
  dealer.forEach((_, k) => (seen[key('d', k)] = true));
  (handOf(me) ?? []).forEach((_, k) => (seen[key(me, k)] = true));
  el.querySelectorAll('[data-mv]').forEach(b => (b.onclick = () => play(b.dataset.mv)));
  const r = el.querySelector('#bjBet'), rb = el.querySelector('#bjBetBtn');
  if (r) {
    const upd = () => { betVal = +r.value; rb.textContent = t('bet', { n: betVal }); };
    r.oninput = upd; upd();
    rb.onclick = () => play({ bet: betVal });
  }
}
