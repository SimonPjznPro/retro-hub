// Boom Immo : jeu de propriétés rapide (partie en tours limités, enchères éclair, coups bas, duels, rachats forcés).
import { die } from './perudo.js';

export const meta = {
  id: 'boom',
  name: { fr: 'Boom Immo', en: 'Property Boom' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: { fr: 'Achetez, construisez, piégez vos amis : le plus riche après le dernier tour gagne.', en: 'Buy, build, trick your friends: richest after the last round wins.' },
  options: [{ id: 'rounds', label: { fr: 'Durée', en: 'Length' }, choices: [
    { id: '10', label: { fr: '10 tours (≈ 30 min)', en: '10 rounds (≈ 30 min)' } },
    { id: '6', label: { fr: '6 tours (rapide)', en: '6 rounds (quick)' } },
    { id: '15', label: { fr: '15 tours (long)', en: '15 rounds (long)' } }] }],
  rules: {
    fr: `<p><b>But :</b> être le plus riche (argent + propriétés + bâtiments) à la fin du dernier tour. La partie s'arrête aussi dès qu'un joueur est ruiné.</p>
      <p><b>Départ rapide :</b> 1500 💰 et 2 propriétés tirées au hasard chacun (1 seule au-delà de 8 joueurs).</p>
      <p><b>À votre tour :</b> avant de lancer les dés, vous pouvez construire, racheter ou jouer une carte Coup bas. Puis lancez les 2 dés et avancez.</p>
      <p><b>Propriété libre :</b> achetez-la, ou lancez une <b>enchère éclair</b> : tout le monde mise en secret en même temps, le plus offrant l'emporte.</p>
      <p><b>Loyer :</b> 10 % du prix, ×2 si le propriétaire a les 2 rues de la couleur, ×3 / ×6 / ×10 avec 1 / 2 / 3 bâtiments. <b>🔥 À mi-partie, tous les loyers doublent.</b></p>
      <p><b>Construire 🏠 :</b> il faut les 2 rues de la couleur ; chaque bâtiment coûte la moitié du prix de la rue (3 max).</p>
      <p><b>Rachat forcé 😈 :</b> rachetez la propriété d'un adversaire (avec ses bâtiments) pour 150 % de sa valeur. Il ne peut pas refuser !</p>
      <p><b>Cases :</b> 🏁 Départ (+200 et une carte Coup bas à chaque passage), 🃏 Coup bas (une carte), ❓ Événement surprise, 💸 Taxe (100 dans le Jackpot), 💰 Jackpot (vous raflez la cagnotte), ⚔️ Duel (choisissez un adversaire : chacun lance un dé, le plus fort prend 100 à l'autre).</p>
      <p><b>Cartes Coup bas</b> (3 max en main) : 🦹 Vol (prenez 100 à un joueur), ⛔ Blocage (un joueur passe son prochain tour), 🔀 Échange (échangez une de vos rues sans bâtiment contre une rue adverse sans bâtiment), 🛡️ Bouclier (annule automatiquement votre prochain loyer).</p>`,
    en: `<p><b>Goal:</b> be the richest (cash + properties + buildings) at the end of the last round. The game also ends as soon as a player goes broke.</p>
      <p><b>Quick start:</b> 1500 💰 and 2 random properties each (just 1 beyond 8 players).</p>
      <p><b>On your turn:</b> before rolling, you may build, buy out or play a Dirty Trick card. Then roll 2 dice and move.</p>
      <p><b>Free property:</b> buy it, or start a <b>flash auction</b>: everyone bids secretly at the same time, highest bid wins.</p>
      <p><b>Rent:</b> 10% of the price, ×2 if the owner has both streets of the color, ×3 / ×6 / ×10 with 1 / 2 / 3 buildings. <b>🔥 Halfway through, all rents double.</b></p>
      <p><b>Build 🏠:</b> you need both streets of the color; each building costs half the street price (3 max).</p>
      <p><b>Forced buyout 😈:</b> buy an opponent's property (with its buildings) for 150% of its value. They can't refuse!</p>
      <p><b>Squares:</b> 🏁 Start (+200 and a Dirty Trick card each time you pass), 🃏 Dirty Trick (one card), ❓ Surprise event, 💸 Tax (100 into the Jackpot), 💰 Jackpot (take the pot), ⚔️ Duel (pick an opponent: each rolls a die, the higher takes 100 from the other).</p>
      <p><b>Dirty Trick cards</b> (3 max in hand): 🦹 Steal (take 100 from a player), ⛔ Block (a player skips their next turn), 🔀 Swap (trade one of your streets without buildings for an opponent's street without buildings), 🛡️ Shield (automatically cancels your next rent).</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><rect x="8" y="6" width="104" height="68" rx="8" fill="#c8e6c9" stroke="#2e7d32" stroke-width="3"/>
    <rect x="18" y="16" width="84" height="48" rx="4" fill="#fff8e1"/>
    <path d="M30 50v-14l12-9 12 9v14z" fill="#e53935"/><path d="M58 50V30h20v20z" fill="#1e88e5"/><path d="M82 50V38h12v12z" fill="#fdd835"/>
    <text x="60" y="62" font-size="9" font-weight="900" text-anchor="middle" fill="#6a1b9a">BOOM IMMO</text></svg>`,
};

export const strings = {
  fr: {
    lang: 'fr', roll: '🎲 Lancer les dés', buy: 'Acheter ({n} 💰)', auction: '🔨 Enchère éclair', bid: 'Miser {n} 💰', bidWait: 'Mise envoyée, on attend les autres…',
    auctionOf: 'Enchère éclair : {sq}', secret: 'Chacun mise une fois en secret, le plus offrant gagne (0 = je passe).', duelPick: '⚔️ Duel ! Choisissez votre adversaire',
    hesitates: '{name} réfléchit à acheter {sq}…', duelWait: '{name} choisit un adversaire pour le duel…', build: '🏠 {sq} ({n} 💰)', buyout: '😈 Racheter', buyoutOf: '{sq} à {name} ({n} 💰)',
    yourCards: 'Vos cartes Coup bas', auto: 'auto', target: 'Sur qui ?', mine: 'Votre rue', theirs: 'Rue adverse', confirm: 'Valider', cancel: 'Annuler',
    rent: 'Loyer {n}', round: 'Tour {n}/{max}', hot: '🔥 Loyers ×2', pot: 'Jackpot', final: 'Classement final', worth: 'Fortune',
    statusAuction: '🔨 Enchère éclair sur <b>{sq}</b> !', statusTurn: '{round} — {who}', you: 'À vous', turnOf: 'Au tour de {name}',
    noMoney: "Pas assez d'argent", cantBuild: 'Construction impossible', cantBuyout: 'Rachat impossible', badBid: 'Mise invalide', badTarget: 'Cible invalide',
    steal: '🦹 Vol', block: '⛔ Blocage', swap: '🔀 Échange', shield: '🛡️ Bouclier',
    start: 'Départ', event: 'Événement', duel: 'Duel', tax: 'Taxe', jackpot: 'Jackpot', trap: 'Coup bas',
    t_start: '🏁 {who} passe le Départ : +200', t_card: '🃏 {who} pioche une carte Coup bas', t_rent: '💸 {who} paie {n} à {other}', t_shield: '🛡️ {who} esquive le loyer !',
    t_tax: '💸 {who} paie 100 de taxe', t_pot: '💰 {who} rafle le jackpot : {n} !', t_buy: '🏠 {who} achète {sq}', t_auction: '🔨 {who} remporte {sq} pour {n}',
    t_auctionNone: '🔨 Personne ne veut de {sq}', t_build: '🏗️ {who} construit sur {sq}', t_buyout: '😈 {who} rachète {sq} à {other} pour {n} !',
    t_steal: '🦹 {who} vole {n} à {other}', t_block: '⛔ {other} est bloqué par {who}', t_swap: '🔀 {who} échange {sq} contre {sq2}', t_skipped: '😴 {who} passe son tour',
    t_duelWin: '⚔️ {who} gagne le duel contre {other} : +100', t_duelTie: '⚔️ Égalité, personne ne gagne', t_ev_gift: '🎁 Cadeau de la banque : {who} +150',
    t_ev_party: '🎉 C\'est la fête de {who} : chacun lui donne 30', t_ev_repair: '🔧 Travaux : {who} paie {n}', t_ev_rocket: '🚀 Fusée ! {who} file au Départ',
    t_ev_storm: '🌪️ Tempête : {who} perd 100', t_ev_lucky: '🍀 Coup de chance : {who} pioche une carte', t_ruin: '💀 {who} est ruiné !',
  },
  en: {
    lang: 'en', roll: '🎲 Roll the dice', buy: 'Buy ({n} 💰)', auction: '🔨 Flash auction', bid: 'Bid {n} 💰', bidWait: 'Bid sent, waiting for the others…',
    auctionOf: 'Flash auction: {sq}', secret: 'Everyone bids once in secret, highest bid wins (0 = pass).', duelPick: '⚔️ Duel! Pick your opponent',
    hesitates: '{name} is thinking about buying {sq}…', duelWait: '{name} is picking a duel opponent…', build: '🏠 {sq} ({n} 💰)', buyout: '😈 Buy out', buyoutOf: '{sq} from {name} ({n} 💰)',
    yourCards: 'Your Dirty Trick cards', auto: 'auto', target: 'Who?', mine: 'Your street', theirs: "Opponent's street", confirm: 'Confirm', cancel: 'Cancel',
    rent: 'Rent {n}', round: 'Round {n}/{max}', hot: '🔥 Rents ×2', pot: 'Jackpot', final: 'Final ranking', worth: 'Wealth',
    statusAuction: '🔨 Flash auction on <b>{sq}</b>!', statusTurn: '{round} — {who}', you: 'Your turn', turnOf: "{name}'s turn",
    noMoney: 'Not enough money', cantBuild: "Can't build", cantBuyout: "Can't buy out", badBid: 'Invalid bid', badTarget: 'Invalid target',
    steal: '🦹 Steal', block: '⛔ Block', swap: '🔀 Swap', shield: '🛡️ Shield',
    start: 'Start', event: 'Event', duel: 'Duel', tax: 'Tax', jackpot: 'Jackpot', trap: 'Dirty Trick',
    t_start: '🏁 {who} passes Start: +200', t_card: '🃏 {who} draws a Dirty Trick card', t_rent: '💸 {who} pays {n} to {other}', t_shield: '🛡️ {who} dodges the rent!',
    t_tax: '💸 {who} pays 100 tax', t_pot: '💰 {who} takes the jackpot: {n}!', t_buy: '🏠 {who} buys {sq}', t_auction: '🔨 {who} wins {sq} for {n}',
    t_auctionNone: '🔨 Nobody wants {sq}', t_build: '🏗️ {who} builds on {sq}', t_buyout: '😈 {who} buys {sq} from {other} for {n}!',
    t_steal: '🦹 {who} steals {n} from {other}', t_block: '⛔ {other} is blocked by {who}', t_swap: '🔀 {who} swaps {sq} for {sq2}', t_skipped: '😴 {who} skips a turn',
    t_duelWin: '⚔️ {who} wins the duel against {other}: +100', t_duelTie: '⚔️ Tie, nobody wins', t_ev_gift: '🎁 Bank gift: {who} +150',
    t_ev_party: "🎉 It's {who}'s party: everyone gives them 30", t_ev_repair: '🔧 Repairs: {who} pays {n}', t_ev_rocket: '🚀 Rocket! {who} zooms to Start',
    t_ev_storm: '🌪️ Storm: {who} loses 100', t_ev_lucky: '🍀 Lucky: {who} draws a card', t_ruin: '💀 {who} is broke!',
  },
};

// 8 couleurs de 2 rues : [couleur, [nom fr, nom en, emoji, prix], ...]
const GROUPS = [
  ['#8d6e63', ['Impasse des Chaussettes', 'Sock Alley', '🧦', 60], ['Rue du Bazar', 'Junk Street', '🛍️', 80]],
  ['#4fc3f7', ['Allée des Pigeons', 'Pigeon Lane', '🐦', 100], ['Rue des Patates', 'Potato Road', '🥔', 120]],
  ['#f06292', ['Bd du Karaoké', 'Karaoke Blvd', '🎤', 140], ['Place des Raclettes', 'Cheese Square', '🧀', 160]],
  ['#ff9800', ['Av. des Licornes', 'Unicorn Ave', '🦄', 180], ['Quai des Pirates', 'Pirate Quay', '🏴‍☠️', 200]],
  ['#e53935', ['Rue du Grand Huit', 'Rollercoaster St', '🎢', 220], ['Cours des Ninjas', 'Ninja Court', '🥷', 240]],
  ['#fdd835', ['Bd des Paillettes', 'Glitter Blvd', '✨', 260], ['Place du Disco', 'Disco Plaza', '🪩', 280]],
  ['#43a047', ['Av. des Fusées', 'Rocket Ave', '🚀', 300], ['Rue des Robots', 'Robot Street', '🤖', 320]],
  ['#5e35b1', ['Palais du Bling', 'Bling Palace', '💎', 350], ['Tour Caviar', 'Caviar Tower', '🍾', 400]],
];
const LAYOUT = ['start', 'A', 'A', 'event', 'B', 'B', 'duel', 'C', 'tax', 'C', 'D', 'D', 'jackpot', 'E', 'event', 'E', 'F', 'F', 'trap', 'G', 'G', 'tax', 'H', 'H'];
const ICON = { start: '🏁', event: '❓', duel: '⚔️', tax: '💸', jackpot: '💰', trap: '🃏' };
export const SQUARES = (() => {
  const used = {};
  return LAYOUT.map(k => {
    if (k.length > 1) return { k, icon: ICON[k] };
    const g = 'ABCDEFGH'.indexOf(k);
    used[k] = (used[k] ?? 0) + 1;
    const [fr, en, icon, price] = GROUPS[g][used[k]];
    return { k: 'prop', g, color: GROUPS[g][0], name: { fr, en }, icon, price };
  });
})();
const N = SQUARES.length;
const CARDS = ['steal', 'block', 'swap', 'shield'];
const EVENTS = ['gift', 'party', 'repair', 'rocket', 'storm', 'lucky'];
const rand = k => Math.floor(Math.random() * k);

const fullGroup = (s, p, g) => p != null && SQUARES.every((q, i) => q.g !== g || s.owner[i] === p);
export const hot = s => s.round > s.rounds / 2;
export function rentOf(s, i) {
  const q = SQUARES[i];
  return Math.round((q.price / 10) * (fullGroup(s, s.owner[i], q.g) ? 2 : 1) * [1, 3, 6, 10][s.level[i]] * (hot(s) ? 2 : 1));
}
const value = (s, i) => SQUARES[i].price * (1 + s.level[i] / 2);
export const buyoutCost = (s, i) => Math.round(1.5 * value(s, i));
export const worth = (s, p) => s.cash[p] + SQUARES.reduce((a, q, i) => a + (s.owner[i] === p ? value(s, i) : 0), 0);
export const canBuild = (s, p, i) => SQUARES[i]?.k === 'prop' && s.owner[i] === p && fullGroup(s, p, SQUARES[i].g) && s.level[i] < 3;

export function setup(n, { rounds = '10' } = {}) {
  if (!['6', '10', '15'].includes(String(rounds))) throw new Error('badOption');
  const s = {
    n, round: 1, rounds: Number(rounds), turn: 0, phase: 'roll', pos: Array(n).fill(0), cash: Array(n).fill(1500),
    owner: Array(N).fill(null), level: Array(N).fill(0), hands: Array.from({ length: n }, () => []), blocked: Array(n).fill(false),
    pot: 0, dice: [1, 1], auction: null, log: [], seq: 0, winner: null,
  };
  // Départ rapide : propriétés distribuées au hasard.
  const props = SQUARES.flatMap((q, i) => (q.k === 'prop' ? [i] : []));
  for (let i = props.length - 1; i > 0; i--) { const j = rand(i + 1); [props[i], props[j]] = [props[j], props[i]]; }
  const each = 2 * n <= props.length ? 2 : 1;
  for (let p = 0; p < n; p++) for (let k = 0; k < each; k++) s.owner[props[p * each + k]] = p;
  return s;
}

const say = (s, e) => { s.log.push({ id: ++s.seq, ...e }); if (s.log.length > 10) s.log.shift(); };
const pay = (s, from, to, n) => { s.cash[from] -= n; if (to === 'pot') s.pot += n; else if (to != null) s.cash[to] += n; };
const drawCard = (s, p) => { if (s.hands[p].length < 3) { s.hands[p].push(CARDS[rand(CARDS.length)]); say(s, { p, k: 'card' }); } };

function finish(s) {
  s.phase = 'done';
  const ruined = s.cash.findIndex(c => c < 0);
  if (ruined >= 0) say(s, { p: ruined, k: 'ruin' });
  const w = s.cash.map((_, p) => worth(s, p));
  s.winner = w.indexOf(Math.max(...w));
}

function endTurn(s) {
  s.phase = 'roll'; s.auction = null;
  if (s.cash.some(c => c < 0)) return finish(s);
  let t = s.turn;
  for (;;) {
    t = (t + 1) % s.n;
    if (t === 0 && ++s.round > s.rounds) { s.round = s.rounds; return finish(s); }
    if (!s.blocked[t]) break;
    s.blocked[t] = false;
    say(s, { p: t, k: 'skipped' });
  }
  s.turn = t;
}

function event(s, p) {
  const e = EVENTS[rand(EVENTS.length)];
  let n;
  if (e === 'gift') s.cash[p] += 150;
  else if (e === 'party') for (let i = 0; i < s.n; i++) if (i !== p) pay(s, i, p, 30);
  else if (e === 'repair') pay(s, p, 'pot', (n = 40 * SQUARES.reduce((a, _, i) => a + (s.owner[i] === p ? s.level[i] : 0), 0)));
  else if (e === 'rocket') { s.pos[p] = 0; s.cash[p] += 200; }
  else if (e === 'storm') pay(s, p, 'pot', 100);
  say(s, { p, k: 'ev_' + e, n });
  if (e === 'rocket' || e === 'lucky') drawCard(s, p);
}

function land(s, p, i) {
  const q = SQUARES[i];
  if (q.k === 'prop') {
    const o = s.owner[i];
    if (o == null) { s.phase = 'buy'; return; }
    if (o !== p) {
      const sh = s.hands[p].indexOf('shield');
      if (sh >= 0) { s.hands[p].splice(sh, 1); say(s, { p, k: 'shield' }); }
      else { const n = rentOf(s, i); pay(s, p, o, n); say(s, { p, k: 'rent', n, o }); }
    }
  } else if (q.k === 'tax') { pay(s, p, 'pot', 100); say(s, { p, k: 'tax' }); }
  else if (q.k === 'jackpot') { say(s, { p, k: 'pot', n: s.pot }); s.cash[p] += s.pot; s.pot = 0; }
  else if (q.k === 'trap') drawCard(s, p);
  else if (q.k === 'event') event(s, p);
  else if (q.k === 'duel') { s.phase = 'duel'; return; }
  endTurn(s);
}

const isOther = (s, p, j) => Number.isInteger(j) && j >= 0 && j < s.n && j !== p;

function playCard(s, p, mv) {
  const k = s.hands[p].indexOf(mv.card);
  if (k < 0 || mv.card === 'shield') throw new Error('badMove');
  if (mv.card === 'swap') {
    const { mine, theirs } = mv;
    const o = s.owner[theirs];
    if (s.owner[mine] !== p || s.level[mine] || o == null || o === p || s.level[theirs]) throw new Error('badTarget');
    s.owner[mine] = o; s.owner[theirs] = p;
    say(s, { p, k: 'swap', sq: mine, sq2: theirs, o });
  } else {
    if (!isOther(s, p, mv.target)) throw new Error('badTarget');
    const o = mv.target;
    if (mv.card === 'steal') { const n = Math.min(100, Math.max(0, s.cash[o])); pay(s, o, p, n); say(s, { p, k: 'steal', n, o }); }
    else { s.blocked[o] = true; say(s, { p, k: 'block', o }); }
  }
  s.hands[p].splice(k, 1);
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (s.phase === 'auction') {
    if (s.auction.bids[p] != null) throw new Error('notYourTurn');
    if (!Number.isInteger(mv?.bid) || mv.bid < 0 || mv.bid > Math.max(0, s.cash[p])) throw new Error('badBid');
    s.auction.bids[p] = mv.bid;
    if (s.auction.bids.every(b => b != null)) {
      const { sq, bids } = s.auction, best = Math.max(...bids);
      if (best > 0) {
        let w = s.turn;
        while (bids[w] !== best) w = (w + 1) % s.n; // égalité : le plus proche du joueur actif
        pay(s, w, null, best); s.owner[sq] = w;
        say(s, { p: w, k: 'auction', sq, n: best });
      } else say(s, { p: s.turn, k: 'auctionNone', sq });
      endTurn(s);
    }
    return s;
  }
  if (p !== s.turn || s.phase === 'done') throw new Error('notYourTurn');
  if (s.phase === 'buy') {
    const sq = s.pos[p], price = SQUARES[sq].price;
    if (mv === 'buy') {
      if (s.cash[p] < price) throw new Error('noMoney');
      pay(s, p, null, price); s.owner[sq] = p;
      say(s, { p, k: 'buy', sq });
      endTurn(s);
    } else if (mv === 'auction') { s.phase = 'auction'; s.auction = { sq, bids: Array(s.n).fill(null) }; }
    else throw new Error('badMove');
    return s;
  }
  if (s.phase === 'duel') {
    if (!isOther(s, p, mv?.duel)) throw new Error('badTarget');
    const o = mv.duel, a = 1 + rand(6), b = 1 + rand(6);
    s.dice = [a, b];
    if (a === b) say(s, { p, k: 'duelTie', o });
    else { const [w, l] = a > b ? [p, o] : [o, p]; pay(s, l, w, 100); say(s, { p: w, k: 'duelWin', o: l }); }
    endTurn(s);
    return s;
  }
  // Phase « roll » : actions libres avant de lancer les dés.
  if (mv === 'roll') {
    const d = [1 + rand(6), 1 + rand(6)], from = s.pos[p];
    s.dice = d;
    s.pos[p] = (from + d[0] + d[1]) % N;
    if (from + d[0] + d[1] >= N) { s.cash[p] += 200; say(s, { p, k: 'start' }); drawCard(s, p); }
    land(s, p, s.pos[p]);
  } else if (mv?.build != null) {
    if (!canBuild(s, p, mv.build)) throw new Error('cantBuild');
    const cost = SQUARES[mv.build].price / 2;
    if (s.cash[p] < cost) throw new Error('noMoney');
    pay(s, p, null, cost); s.level[mv.build]++;
    say(s, { p, k: 'build', sq: mv.build });
  } else if (mv?.buyout != null) {
    const i = mv.buyout, o = s.owner[i];
    if (SQUARES[i]?.k !== 'prop' || o == null || o === p) throw new Error('cantBuyout');
    const n = buyoutCost(s, i);
    if (s.cash[p] < n) throw new Error('noMoney');
    pay(s, p, o, n); s.owner[i] = p;
    say(s, { p, k: 'buyout', sq: i, o, n });
  } else if (mv?.card) playCard(s, p, mv);
  else throw new Error('badMove');
  return s;
}

export const waitingFor = s => (s.phase === 'auction' ? s.auction.bids.flatMap((b, i) => (b == null ? [i] : [])) : [s.turn]);

// Cartes en main et mises de l'enchère restent secrètes.
export const view = (s, me) => ({
  ...s, hands: s.hands.map((h, i) => (i === me ? h : h.map(() => 0))),
  auction: s.auction && { ...s.auction, bids: s.auction.bids.map((b, i) => (i === me || b == null ? b : 'hidden')) },
});

export function bot(s, p) {
  const others = [...Array(s.n).keys()].filter(i => i !== p);
  const richest = others.reduce((a, b) => (s.cash[b] > s.cash[a] ? b : a));
  if (s.phase === 'auction') return { bid: Math.max(0, Math.min(s.cash[p] - 200, Math.floor(SQUARES[s.auction.sq].price * (0.5 + Math.random() * 0.6)))) };
  if (s.phase === 'buy') return s.cash[p] >= SQUARES[s.pos[p]].price + 150 ? 'buy' : 'auction';
  if (s.phase === 'duel') return { duel: richest };
  const h = s.hands[p];
  if (h.includes('steal')) return { card: 'steal', target: richest };
  if (h.includes('block') && Math.random() < 0.5) return { card: 'block', target: richest };
  const b = SQUARES.findIndex((q, i) => canBuild(s, p, i) && s.cash[p] >= q.price / 2 + 300);
  return b >= 0 ? { build: b } : 'roll';
}

const sqName = (i, t) => (i == null ? '' : SQUARES[i].name?.[t('lang')] ?? t(SQUARES[i].k));

export function status(s, { me, t, players, colors }) {
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  if (s.phase === 'auction') return t('statusAuction', { sq: esc(sqName(s.auction.sq, t)) });
  const who = s.turn === me ? `<b>${t('you')}</b>` : t('turnOf', { name: `<span style="color:${colors[s.turn]}">●</span> ${esc(players[s.turn]?.name ?? '?')}` });
  return t('statusTurn', { round: t('round', { n: s.round, max: s.rounds }), who }) + (hot(s) ? ` — ${t('hot')}` : '');
}

export const seat = (s, i) => `💰 ${s.cash[i]}${s.blocked[i] ? ' ⛔' : ''}`;

// ---------- Affichage : plateau SVG 7×7 cases, jetons animés, bulles d'événements ----------

const XY = i => (i <= 6 ? [6 - i, 6] : i <= 12 ? [0, 12 - i] : i <= 18 ? [i - 12, 0] : [6, i - 18]); // départ en bas à droite, sens horaire
const SLOTS = [[-20, 18], [0, 18], [20, 18], [-20, 34], [0, 34], [20, 34], [-30, 0], [30, 0], [-10, 2], [10, 2]];
const tokXY = (i, slot) => { const [x, y] = XY(i); const [dx, dy] = SLOTS[slot % SLOTS.length]; return [x * 100 + 50 + dx, y * 100 + 50 + dy]; };

function split(name) {
  if (name.length <= 13) return [name];
  const mid = name.length / 2, spaces = [...name.matchAll(/ /g)].map(m => m.index);
  const at = spaces.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a), spaces[0] ?? name.length);
  return [name.slice(0, at), name.slice(at + 1)];
}

function squareSVG(s, i, t, colors) {
  const q = SQUARES[i], [x, y] = XY(i), o = s.owner[i];
  const esc = v => String(v).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  let inner;
  if (q.k === 'prop') {
    const lines = split(q.name[t('lang')]);
    inner = `<rect x="3" y="3" width="94" height="22" rx="6" fill="${q.color}"/>
      <text x="50" y="19" font-size="13" text-anchor="middle">${['', '🏠', '🏠🏠', '🏨'][s.level[i]]}</text>
      <text x="50" y="52" font-size="26" text-anchor="middle">${q.icon}</text>
      ${lines.map((l, k) => `<text x="50" y="${(lines.length > 1 ? 66 : 72) + k * 11}" font-size="9.5" text-anchor="middle" fill="#333">${esc(l)}</text>`).join('')}
      <text x="50" y="94" font-size="10.5" font-weight="700" text-anchor="middle" fill="${o == null ? '#2e7d32' : '#c62828'}">${o == null ? q.price + ' 💰' : t('rent', { n: rentOf(s, i) })}</text>`;
  } else {
    inner = `<text x="50" y="58" font-size="${i % 6 ? 34 : 44}" text-anchor="middle">${q.icon}</text>
      <text x="50" y="88" font-size="12" font-weight="800" text-anchor="middle" fill="#333">${esc(t(q.k))}${q.k === 'jackpot' ? ' ' + s.pot : ''}</text>`;
  }
  const ownerRing = o == null ? '' : `<rect x="3" y="3" width="94" height="94" rx="8" fill="none" stroke="${colors[o]}" stroke-width="6"/>
    <circle cx="88" cy="88" r="7" fill="${colors[o]}" stroke="#fff" stroke-width="2"/>`;
  return `<g transform="translate(${x * 100} ${y * 100})" class="bm-sq" data-sq="${i}">
    <rect x="3" y="3" width="94" height="94" rx="8" fill="${q.k === 'prop' ? '#fffdf5' : i % 6 ? '#fff3e0' : '#ffe0b2'}" stroke="#0002"/>${inner}${ownerRing}</g>`;
}

const CSS = `
  .bm { display:grid; grid-template-columns:minmax(0,1fr) 270px; gap:14px; align-items:start; position:relative; }
  @media (max-width:760px) { .bm { grid-template-columns:1fr; } }
  .bm-board { width:100%; height:auto; display:block; border-radius:18px; background:linear-gradient(135deg,#a5d6a7,#81c784); box-shadow:0 6px 18px #0004; }
  .bm-tok { transition:transform .16s linear; }
  .bm-tok.hit circle { animation:bm-hit .6s ease-out 2; }
  @keyframes bm-hit { 50% { r:22; stroke-width:6; } }
  .bm-title { font:900 54px system-ui,sans-serif; letter-spacing:4px; }
  .bm-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .bm-box h3 { margin:0 0 8px; font-size:1rem; }
  .bm-act { display:flex; flex-direction:column; gap:8px; }
  .bm-act button { text-align:left; }
  .bm-act .big { font-size:1.25rem; padding:14px; text-align:center; }
  .bm-act label { display:flex; flex-direction:column; gap:4px; } .bm-act select { width:100%; max-width:100%; }
  .bm-pl { display:flex; align-items:center; gap:6px; padding:6px; border-radius:8px; border-left:5px solid; margin-bottom:4px; flex-wrap:wrap; }
  .bm-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .bm-pl b { margin-left:auto; }
  .bm-chips { width:100%; display:flex; gap:3px; flex-wrap:wrap; }
  .bm-chips span { width:14px; height:14px; border-radius:3px; font-size:9px; display:grid; place-items:center; }
  .bm-card { border:2px solid #8886; border-radius:10px; padding:10px; text-align:center; }
  .bm-card .band { height:16px; border-radius:6px; margin:-4px -4px 6px; }
  .bm-card .em { font-size:2.4rem; }
  .bm-hand { display:flex; gap:6px; flex-wrap:wrap; }
  .bm-hand button { padding:8px 10px; }
  .bm-toasts { position:absolute; left:0; right:270px; top:36%; display:flex; flex-direction:column; gap:6px; align-items:center; pointer-events:none; z-index:2; }
  @media (max-width:760px) { .bm-toasts { right:0; top:20%; } }
  .bm-toast { background:#000d; color:#fff; padding:7px 16px; border-radius:20px; font-weight:600; animation:bm-pop 2.2s ease-out forwards; max-width:90%; text-align:center; }
  @keyframes bm-pop { 0% { transform:scale(.5); opacity:0 } 10% { transform:scale(1.1); opacity:1 } 18% { transform:scale(1) } 82% { opacity:1 } 100% { opacity:0; transform:translateY(-12px) } }
  .bm-dice.rolling svg { animation:bm-roll .6s ease-out; }
  @keyframes bm-roll { 0% { transform:rotate(-200deg) scale(.5) } 100% { transform:none } }
  input[type=range].bm-bid { width:100%; accent-color:var(--accent); padding:0; }
`;

let prev = null, lastSeq = 0, cardSel = null, bidVal = null; // positions affichées, événements déjà montrés, carte en cours de jeu

export function render(s, el, opts) {
  const { me, play, t, players, colors } = opts;
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const sq = i => esc(sqName(i, t));
  const mine = s.turn === me && s.phase !== 'done';
  const others = [...Array(s.n).keys()].filter(i => i !== me);
  const fresh = s.log.filter(e => e.id > lastSeq);
  const rolled = fresh.length > 0 && prev && s.pos.some((p, i) => p !== prev[i]);

  // Plateau
  const board = `<svg class="bm-board" viewBox="0 0 700 700">${SQUARES.map((_, i) => squareSVG(s, i, t, colors)).join('')}
    <g transform="translate(350 250) rotate(-8)"><text class="bm-title" text-anchor="middle" fill="#6a1b9a" stroke="#fff" stroke-width="10" paint-order="stroke">BOOM IMMO</text></g>
    <g class="bm-dice ${rolled ? 'rolling' : ''}"><g transform="translate(272 310)">${die(s.dice[0], '#ffffff', 70, '', false)}</g><g transform="translate(358 310)">${die(s.dice[1], '#ffffff', 70, '', false)}</g></g>
    <text x="350" y="430" font-size="26" font-weight="800" text-anchor="middle" fill="#1b5e20">💰 ${t('pot')} : ${s.pot}</text>
    <text x="350" y="468" font-size="20" font-weight="700" text-anchor="middle" fill="#1b5e20">${t('round', { n: s.round, max: s.rounds })}${hot(s) ? '  ' + t('hot') : ''}</text>
    ${s.pos.map((_, i) => `<g class="bm-tok" data-i="${i}"><circle r="13" fill="${colors[i]}" stroke="#fff" stroke-width="3"/>
      <text y="5" font-size="13" font-weight="800" text-anchor="middle" fill="#fff">${esc([...(players[i]?.name ?? '?')][0]?.toUpperCase() ?? '?')}</text></g>`).join('')}</svg>`;

  // Actions
  let act = '';
  const card = i => `<div class="bm-card"><div class="band" style="background:${SQUARES[i].color}"></div><div class="em">${SQUARES[i].icon}</div><b>${sq(i)}</b>
    <div>${SQUARES[i].price} 💰 · ${t('rent', { n: Math.round((SQUARES[i].price / 10) * (hot(s) ? 2 : 1)) })}</div></div>`;
  if (s.phase === 'done') {
    const rank = [...Array(s.n).keys()].sort((a, b) => worth(s, b) - worth(s, a));
    act = `<h3>🏆 ${t('final')}</h3>${rank.map((i, k) => `<div class="bm-pl" style="border-color:${colors[i]}">${k + 1}. ${name(i)}<b>${worth(s, i)} 💰</b></div>`).join('')}`;
  } else if (s.phase === 'auction') {
    const cash = Math.max(0, s.cash[me] ?? 0);
    if (s.auction.bids[me] == null) {
      bidVal = Math.min(bidVal ?? Math.round(SQUARES[s.auction.sq].price / 2), cash);
      act = `<h3>${t('auctionOf', { sq: sq(s.auction.sq) })}</h3>${card(s.auction.sq)}<p class="note">${t('secret')}</p>
        <input type="range" class="bm-bid" min="0" max="${cash}" step="10" value="${bidVal}"><button class="primary big" id="bmBid"></button>`;
    } else act = `<h3>${t('auctionOf', { sq: sq(s.auction.sq) })}</h3>${card(s.auction.sq)}<p>${t('bidWait')}</p>`;
  } else if (s.phase === 'buy') {
    const i = s.pos[s.turn];
    act = mine ? `${card(i)}<button class="primary big" data-mv="buy" ${s.cash[me] < SQUARES[i].price ? 'disabled' : ''}>${t('buy', { n: SQUARES[i].price })}</button>
      <button class="big" data-mv="auction">${t('auction')}</button>` : `${card(i)}<p>${t('hesitates', { name: name(s.turn), sq: sq(i) })}</p>`;
  } else if (s.phase === 'duel') {
    act = mine ? `<h3>${t('duelPick')}</h3>${others.map(i => `<button data-duel="${i}">${name(i)} (💰 ${s.cash[i]})</button>`).join('')}`
      : `<p>${t('duelWait', { name: name(s.turn) })}</p>`;
  } else if (mine && cardSel) {
    const free = p => SQUARES.flatMap((q, i) => (q.k === 'prop' && (p === me ? s.owner[i] === me : s.owner[i] != null && s.owner[i] !== me) && !s.level[i] ? [i] : []));
    act = cardSel === 'swap'
      ? `<h3>${t('swap')}</h3><label>${t('mine')} <select id="bmMine">${free(me).map(i => `<option value="${i}">${sq(i)}</option>`).join('')}</select></label>
        <label>${t('theirs')} <select id="bmTheirs">${free(-1).map(i => `<option value="${i}">${sq(i)} (${esc(players[s.owner[i]]?.name ?? '?')})</option>`).join('')}</select></label>
        <button class="primary" id="bmSwap" ${free(me).length && free(-1).length ? '' : 'disabled'}>${t('confirm')}</button><button id="bmCancel">${t('cancel')}</button>`
      : `<h3>${t(cardSel)} — ${t('target')}</h3>${others.map(i => `<button data-target="${i}">${name(i)} (💰 ${s.cash[i]})</button>`).join('')}<button id="bmCancel">${t('cancel')}</button>`;
  } else if (mine) {
    const builds = SQUARES.flatMap((q, i) => (canBuild(s, me, i) ? [i] : []));
    const outs = SQUARES.flatMap((q, i) => (q.k === 'prop' && s.owner[i] != null && s.owner[i] !== me ? [i] : []));
    act = `<button class="primary big" data-mv="roll">${t('roll')}</button>
      ${builds.map(i => `<button data-build="${i}" ${s.cash[me] < SQUARES[i].price / 2 ? 'disabled' : ''}>${t('build', { sq: sq(i), n: SQUARES[i].price / 2 })}</button>`).join('')}
      ${outs.length ? `<label>${t('buyout')} <select id="bmOut">${outs.map(i => `<option value="${i}" ${s.cash[me] < buyoutCost(s, i) ? 'disabled' : ''}>${t('buyoutOf', { sq: sq(i), name: esc(players[s.owner[i]]?.name ?? '?'), n: buyoutCost(s, i) })}</option>`).join('')}</select></label>
        <button id="bmBuyout">${t('buyout')}</button>` : ''}`;
  }
  const hand = s.hands[me] ?? [];
  const handBox = hand.length ? `<div class="bm-box"><h3>${t('yourCards')}</h3><div class="bm-hand">${hand.map(c =>
    `<button data-card="${c}" ${c === 'shield' || !mine || s.phase !== 'roll' ? 'disabled' : ''}>${t(c)}${c === 'shield' ? ` (${t('auto')})` : ''}</button>`).join('')}</div></div>` : '';

  const list = players.map((_, i) => `<div class="bm-pl ${i === s.turn && s.phase !== 'done' ? 'turn' : ''}" style="border-color:${colors[i]}">${name(i)}${s.blocked[i] ? ' ⛔' : ''}
      <b>💰 ${s.cash[i]}</b><span class="bm-chips">${SQUARES.map((q, k) => (s.owner[k] === i ? `<span title="${sq(k)}" style="background:${q.color}">${s.level[k] || ''}</span>` : '')).join('')}
      ${s.hands[i].length ? ` 🃏${s.hands[i].length}` : ''}</span></div>`).join('');

  el.innerHTML = `<style>${CSS}</style><div class="bm"><div class="bm-toasts"></div><div>${board}</div>
    <div>${act ? `<div class="bm-box bm-act">${act}</div>` : ''}${handBox}<div class="bm-box">${list}</div></div></div>`;

  // Branchements
  el.querySelectorAll('[data-mv]').forEach(b => (b.onclick = () => play(b.dataset.mv)));
  el.querySelectorAll('[data-build]').forEach(b => (b.onclick = () => play({ build: +b.dataset.build })));
  el.querySelectorAll('[data-duel]').forEach(b => (b.onclick = () => play({ duel: +b.dataset.duel })));
  el.querySelectorAll('[data-card]').forEach(b => (b.onclick = () => { cardSel = b.dataset.card; render(s, el, opts); }));
  el.querySelectorAll('[data-target]').forEach(b => (b.onclick = () => { const c = cardSel; cardSel = null; play({ card: c, target: +b.dataset.target }); }));
  const q = id => el.querySelector('#' + id);
  if (q('bmCancel')) q('bmCancel').onclick = () => { cardSel = null; render(s, el, opts); };
  if (q('bmSwap')) q('bmSwap').onclick = () => { cardSel = null; play({ card: 'swap', mine: +q('bmMine').value, theirs: +q('bmTheirs').value }); };
  if (q('bmBuyout')) q('bmBuyout').onclick = () => play({ buyout: +q('bmOut').value });
  const range = el.querySelector('.bm-bid'), bidBtn = q('bmBid');
  if (range) {
    const upd = () => { bidVal = +range.value; bidBtn.textContent = t('bid', { n: bidVal }); };
    range.oninput = upd; upd();
    bidBtn.onclick = () => { play({ bid: bidVal }); bidVal = null; };
  }
  if (s.phase !== 'roll' || !mine) cardSel = null;

  // Jetons : déplacement case par case depuis la position précédente.
  const slots = s.pos.map((p, i) => s.pos.slice(0, i).filter(o => o === p).length);
  const from = prev && prev.length === s.n ? prev : s.pos;
  prev = [...s.pos];
  el.querySelectorAll('.bm-tok').forEach(g => {
    const i = +g.dataset.i;
    const put = p => { const [x, y] = tokXY(p, slots[i]); g.style.transform = `translate(${x}px,${y}px)`; };
    let cur = from[i];
    const steps = (s.pos[i] - cur + N) % N;
    g.style.transition = 'none'; put(cur); void g.getBBox(); g.style.transition = '';
    if (!steps) return;
    if (steps > 12) return setTimeout(() => put(s.pos[i]), 50); // fusée : saut direct
    const step = () => { if (!g.isConnected) return; cur = (cur + 1) % N; put(cur); if (cur !== s.pos[i]) setTimeout(step, 170); };
    setTimeout(step, 400); // laisse rouler les dés
  });

  // Bulles d'événements + jeton concerné qui clignote.
  lastSeq = s.seq;
  const box = el.querySelector('.bm-toasts');
  const plain = i => players[i]?.name ?? '?';
  fresh.slice(-4).forEach((e, k) => setTimeout(() => {
    if (!box.isConnected) return;
    const d = document.createElement('div');
    d.className = 'bm-toast';
    d.textContent = t('t_' + e.k, { who: plain(e.p), other: plain(e.o), n: e.n, sq: sqName(e.sq, t), sq2: sqName(e.sq2, t) }); // textContent : pas d'injection via les pseudos
    box.append(d);
    setTimeout(() => d.remove(), 2300);
    const tok = el.querySelector(`.bm-tok[data-i="${e.p}"]`);
    if (tok) { tok.classList.remove('hit'); void tok.getBBox(); tok.classList.add('hit'); }
  }, 700 + k * 600));
}

Object.assign(strings.fr, { h_roll: '{name} lance les dés : {n}', h_bid: '{name} a misé', h_auction: '{name} lance une enchère éclair' });
Object.assign(strings.en, { h_roll: '{name} rolls: {n}', h_bid: '{name} placed a bid', h_auction: '{name} starts a flash auction' });
const sqT = i => (i == null ? '' : SQUARES[i].name ?? { fr: strings.fr[SQUARES[i].k], en: strings.en[SQUARES[i].k] });
export function describe(b, p, mv, a) {
  const out = mv === 'roll' ? [{ k: 'h_roll', a: { n: a.dice[0] + a.dice[1] } }] : mv?.bid != null ? [{ k: 'h_bid' }] : mv === 'auction' ? [{ k: 'h_auction' }] : [];
  for (const e of a.log.filter(e => e.id > b.seq)) out.push({ p: e.p, k: 't_' + e.k, a: { o: e.o, n: e.n, sq: sqT(e.sq), sq2: sqT(e.sq2) } });
  return out;
}
export const center = s => `💰 ${s.pot}`;
