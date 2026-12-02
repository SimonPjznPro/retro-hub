// Perudo : enchères sur les dés cachés de tous les joueurs. Les 1 (Pacos) sont jokers, sauf en Palifico.
export const meta = {
  id: 'perudo',
  name: { fr: 'Dés menteurs', en: "Liar's Dice" }, // jeu traditionnel (Dudo), sans le nom commercial
  bgg: 45,
  minPlayers: 2,
  maxPlayers: 10,
  summary: {
    fr: 'Bluff aux dés : surenchérissez ou criez « Dudo ! ». Les 1 sont jokers.',
    en: 'Dice bluffing: raise the bid or call "Dudo!". 1s are wild.',
  },
  rules: {
    fr: `<p>Chaque joueur a 5 dés cachés sous son gobelet. À chaque manche, tout le monde relance.</p>
      <p><b>Enchère :</b> on annonce une quantité et une valeur pour <i>tous</i> les dés en jeu (« cinq 3 »). Les 1 (Pacos) sont jokers et comptent pour toutes les valeurs.</p>
      <p><b>Surenchérir :</b> augmenter la quantité, ou garder la quantité avec une valeur plus haute. Passer aux Pacos : au moins la moitié (arrondie au-dessus). Revenir des Pacos : au moins le double + 1. On ne peut pas ouvrir sur les Pacos.</p>
      <p><b>Dudo !</b> : on conteste l'enchère précédente. Tous les dés sont révélés : si l'enchère était fausse, l'enchérisseur perd un dé ; sinon le contestataire en perd un.</p>
      <p><b>Calza !</b> : on parie que l'enchère est exacte. Si oui, on regagne un dé (5 max) ; sinon on en perd un.</p>
      <p>Le perdant de la manche commence la suivante. Sans dé, on est éliminé ; le dernier joueur en jeu gagne.</p>
      <p><b>Palifico :</b> quand un joueur tombe à 1 dé pour la première fois, la manche suivante se joue sans jokers et la valeur annoncée ne peut plus changer.</p>`,
    en: `<p>Each player has 5 dice hidden under a cup. Everyone rerolls each round.</p>
      <p><b>Bid:</b> announce a quantity and face for <i>all</i> dice in play ("five 3s"). 1s (Pacos) are wild and count as any face.</p>
      <p><b>Raise:</b> increase the quantity, or keep it with a higher face. Switching to Pacos: at least half (rounded up). Leaving Pacos: at least double + 1. You can't open on Pacos.</p>
      <p><b>Dudo!</b>: challenge the previous bid. All dice are revealed: if the bid was wrong the bidder loses a die, otherwise the challenger does.</p>
      <p><b>Calza!</b>: claim the bid is exact. If right, gain a die back (max 5); if not, lose one.</p>
      <p>The round's loser starts the next one. With no dice left you are out; the last player standing wins.</p>
      <p><b>Palifico:</b> when a player drops to 1 die for the first time, the next round has no wild 1s and the face cannot change.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><path d="M10 75L22 15h36l12 60z" fill="#6d4c41"/>
    <rect x="72" y="40" width="34" height="34" rx="6" fill="#fff" stroke="#8888" stroke-width="2"/>
    <circle cx="81" cy="49" r="4"/><circle cx="89" cy="57" r="4"/><circle cx="97" cy="65" r="4"/></svg>`,
};

export const strings = {
  fr: {
    yourDice: 'Vos dés :', dice: '{n} dé(s)', out: 'éliminé', currentBid: 'Enchère : {q} × {f} par {name}',
    noBid: 'Aucune enchère : à {name} d’ouvrir', bid: 'Enchérir', dudo: 'Dudo !', calza: 'Calza !',
    palifico: 'Palifico ! Les 1 ne sont pas jokers et la valeur ne change pas.',
    lastRound: 'Manche précédente : {name} a crié {action} sur {q} × {f} — il y en avait {actual}.',
    lost: '{name} perd un dé.', gained: '{name} gagne un dé.', quantity: 'Quantité', face: 'Valeur',
    noBidYet: 'Aucune enchère à contester', mustRaise: 'Il faut surenchérir', badBid: 'Enchère invalide',
    noPacosOpen: 'On ne peut pas ouvrir sur les Pacos (1)', palificoFace: 'En Palifico, la valeur ne change pas',
    diceInPlay: 'Dés en jeu', total: 'Total', by: 'par {name}', bidOf: 'Enchérir : {q} ×', yourBid: 'Votre enchère',
  },
  en: {
    yourDice: 'Your dice:', dice: '{n} dice', out: 'out', currentBid: 'Bid: {q} × {f} by {name}',
    noBid: 'No bid yet: {name} opens', bid: 'Bid', dudo: 'Dudo!', calza: 'Calza!',
    palifico: 'Palifico! 1s are not wild and the face is locked.',
    lastRound: 'Last round: {name} called {action} on {q} × {f} — there were {actual}.',
    lost: '{name} loses a die.', gained: '{name} gains a die.', quantity: 'Quantity', face: 'Face',
    noBidYet: 'No bid to challenge', mustRaise: 'You must raise the bid', badBid: 'Invalid bid',
    noPacosOpen: "You can't open on Pacos (1s)", palificoFace: 'In Palifico the face is locked',
    diceInPlay: 'Dice in play', total: 'Total', by: 'by {name}', bidOf: 'Bid: {q} ×', yourBid: 'Your bid',
  },
};

const roll = n => Array.from({ length: n }, () => 1 + Math.floor(Math.random() * 6));
const nextAlive = (dice, i) => { do i = (i + 1) % dice.length; while (!dice[i].length); return i; };

function newRound(state, counts, starter, palifico) {
  const alive = counts.filter(Boolean).length;
  const dice = counts.map(roll);
  return {
    ...state,
    dice,
    round: (state.round ?? 0) + 1, // sert à déclencher l'animation de lancer
    turn: counts[starter] ? starter : nextAlive(dice, starter),
    bid: null,
    palifico,
    winner: alive === 1 ? counts.findIndex(Boolean) : null,
  };
}

export function setup(n) {
  return newRound({ hadPalifico: Array(n).fill(false), last: null }, Array(n).fill(5), 0, false);
}

// Vrai si `next` = [q, f] surenchérit sur `prev` (règles BGG/Perudo standard).
export function isRaise(prev, [q, f], palifico) {
  if (!prev) return palifico || f !== 1;
  if (palifico) return f === prev.f && q > prev.q;
  if (prev.f === 1 && f !== 1) return q >= prev.q * 2 + 1;
  if (prev.f !== 1 && f === 1) return q >= Math.ceil(prev.q / 2);
  return q > prev.q || (q === prev.q && f > prev.f);
}

export function move(state, player, mv) {
  if (player !== state.turn) throw new Error('notYourTurn');
  const total = state.dice.flat().length;

  if (Array.isArray(mv?.bid)) {
    const [q, f] = mv.bid;
    if (!Number.isInteger(q) || !Number.isInteger(f) || q < 1 || q > total || f < 1 || f > 6) throw new Error('badBid');
    if (!state.bid && !state.palifico && f === 1) throw new Error('noPacosOpen');
    if (state.bid && state.palifico && f !== state.bid.f) throw new Error('palificoFace');
    if (!isRaise(state.bid, [q, f], state.palifico)) throw new Error('mustRaise');
    return { ...state, bid: { q, f, by: player }, turn: nextAlive(state.dice, player) };
  }

  if (mv !== 'dudo' && mv !== 'calza') throw new Error('badBid');
  const { bid } = state;
  if (!bid) throw new Error('noBidYet');
  const actual = state.dice.flat().filter(d => d === bid.f || (d === 1 && !state.palifico)).length;
  const counts = state.dice.map(d => d.length);
  let loser = null, gainer = null;
  if (mv === 'dudo') loser = actual < bid.q ? bid.by : player;
  else if (actual === bid.q) gainer = player;
  else loser = player;
  if (gainer != null) counts[gainer] = Math.min(5, counts[gainer] + 1);
  if (loser != null) counts[loser]--;

  const hadPalifico = [...state.hadPalifico];
  const palifico = loser != null && counts[loser] === 1 && !hadPalifico[loser];
  if (palifico) hadPalifico[loser] = true;
  const last = { revealed: state.dice, bid, caller: player, action: mv, actual, loser, gainer, wild: !state.palifico };
  return newRound({ ...state, hadPalifico, last }, counts, loser ?? gainer, palifico);
}

// Fantôme simple : conteste parfois, sinon surenchérit d'un dé sur la même valeur.
export function bot(state) {
  const { bid } = state;
  const total = state.dice.flat().length;
  if (bid && (bid.q >= total || Math.random() < 0.3)) return 'dudo';
  if (!bid) return { bid: [1, 2 + Math.floor(Math.random() * 5)] };
  return { bid: [bid.q + 1, bid.f] };
}

// Chacun ne voit que ses dés ; ceux des autres sont remplacés par 0.
export function view(state, player) {
  return { ...state, dice: state.dice.map((d, i) => (i === player ? d : d.map(() => 0))) };
}

// ---------- Affichage (navigateur uniquement) ----------

const PIPS = {
  1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 25], [72, 25], [28, 50], [72, 50], [28, 75], [72, 75]],
};
// Points foncés sur les couleurs claires (jaune...), blancs sinon.
const ink = c => (parseInt(c.slice(1, 3), 16) * 299 + parseInt(c.slice(3, 5), 16) * 587 + parseInt(c.slice(5, 7), 16) * 114) / 1000 > 160 ? '#222' : '#fff';

// Dé SVG dans la couleur du joueur ; face 0 = dé caché.
// joker : le 1 (Paco) est dessiné comme un joker, puisqu'il remplace toutes les valeurs.
export function die(face, color, size = 56, extra = '', joker = true) {
  const p = ink(color);
  const body = face === 1 && joker
    ? '<text x="50" y="71" font-size="58" text-anchor="middle">🃏</text>'
    : face
    ? PIPS[face].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${face === 1 ? 13 : 9}" fill="${p}"/>`).join('')
    : `<text x="50" y="67" font-size="46" font-weight="700" text-anchor="middle" fill="${p}">?</text>`;
  return `<svg class="pz-die" ${extra} width="${size}" height="${size}" viewBox="0 0 100 100" role="img" aria-label="${face || '?'}">
    <rect x="5" y="5" width="90" height="90" rx="18" fill="${color}" stroke="#0004" stroke-width="3"/>${body}</svg>`;
}

const CSS = `
  .pz { display:grid; grid-template-columns:1fr 230px; gap:16px; align-items:start; }
  @media (max-width:700px) { .pz { grid-template-columns:1fr; } }
  .pz-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .pz-bid { display:flex; align-items:center; gap:12px; font-size:1.6rem; font-weight:700; flex-wrap:wrap; }
  .pz-mine { display:flex; gap:10px; flex-wrap:wrap; }
  .pz-mine.rolling .pz-die { animation:pz-roll .7s ease-out; }
  @keyframes pz-roll { 0% { transform:translateY(-30px) rotate(-200deg) scale(.6); opacity:.2 } 70% { transform:translateY(4px) rotate(15deg) } 100% { transform:none } }
  .pz-side h3 { margin:0 0 8px; }
  .pz-side .pl { display:flex; align-items:center; gap:6px; padding:6px; border-radius:8px; }
  .pz-side .pl.turn { background:#8882; outline:2px solid var(--accent); }
  .pz-side .pl.out { opacity:.35; }
  .pz-side .cnt { margin-left:auto; font-weight:700; }
  .pz-side .total { border-top:1px solid #8884; margin-top:8px; padding-top:8px; font-size:1.2rem; font-weight:700; display:flex; justify-content:space-between; }
  .pz-pad { display:flex; gap:8px; flex-wrap:wrap; margin:10px 0; }
  .pz-pad button { padding:4px; border-radius:12px; border:3px solid transparent; background:none; }
  .pz-pad button.sel { border-color:var(--accent); }
  .pz-pad button:disabled { opacity:.25; }
  .pz-q { display:flex; align-items:center; gap:12px; }
  .pz-q input { flex:1; padding:0; accent-color:var(--accent); }
  .pz-q b { font-size:2rem; min-width:2ch; text-align:center; }
  .pz-reveal .dim { opacity:.3; }
`;

let lastRound = null; // animation du lancer : une fois par nouvelle manche

export function render(state, el, { me, play, t, players, colors }) {
  const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const myTurn = state.turn === me && state.winner == null;
  const { bid, last, palifico } = state;
  const total = state.dice.flat().length;
  const mine = state.dice[me] ?? [];
  const rolling = state.round !== lastRound;
  lastRound = state.round;

  // Plus petite enchère valide, proposée par défaut.
  let q = bid ? bid.q + 1 : 1, f = bid ? bid.f : 2;
  if (palifico && !bid) f = mine[0] ?? 2;

  const side = `<aside class="pz-box pz-side"><h3>${t('diceInPlay')}</h3>
    ${state.dice.map((d, i) => `<div class="pl ${i === state.turn ? 'turn' : ''} ${d.length ? '' : 'out'}">
      ${name(i)}<span class="cnt">${d.length || t('out')}</span></div>
      <div style="margin:0 0 4px 22px">${d.map(() => die(0, colors[i], 18)).join(' ')}</div>`).join('')}
    <div class="total"><span>${t('total')}</span><span>${total}</span></div></aside>`;

  const bidBox = `<div class="pz-box">${bid
    ? `<div class="pz-bid">${bid.q} × ${die(bid.f, colors[bid.by], 52)} <small style="font-size:1rem;font-weight:400">${t('by', { name: name(bid.by) })}</small></div>`
    : `<b>${t('noBid', { name: name(state.turn) })}</b>`}</div>`;

  const reveal = last ? `<div class="pz-box pz-reveal note">
    <p>${t('lastRound', { name: name(last.caller), action: t(last.action), q: last.bid.q, f: last.bid.f, actual: last.actual })}
      ${last.loser != null ? t('lost', { name: name(last.loser) }) : t('gained', { name: name(last.gainer) })}</p>
    ${last.revealed.map((d, i) => d.length ? `<div>${name(i)} : ${d.map(x =>
      die(x, colors[i], 26, (x === last.bid.f || (x === 1 && last.wild)) ? '' : 'class="pz-die dim"')).join(' ')}</div>` : '').join('')}
  </div>` : '';

  const controls = myTurn ? `<div class="pz-box"><h3 style="margin-top:0">${t('yourBid')}</h3>
    <label class="pz-q">${t('quantity')} <input id="pq" type="range" min="1" max="${total}" value="${Math.min(q, total)}"><b id="pqv"></b></label>
    <div class="pz-pad" role="group" aria-label="${t('face')}">${[1, 2, 3, 4, 5, 6].map(x =>
      `<button data-f="${x}" aria-label="${t('face')} ${x}">${die(x, colors[me], 48)}</button>`).join('')}</div>
    <div class="row"><button class="primary" id="pbid"></button>
      ${bid ? `<button id="pdudo">${t('dudo')}</button><button id="pcalza">${t('calza')}</button>` : ''}</div></div>` : '';

  el.innerHTML = `<style>${CSS}</style><div class="pz"><div>
    ${palifico ? `<p><b>${t('palifico')}</b></p>` : ''}
    ${bidBox}
    <div class="pz-box"><div class="note">${t('yourDice')}</div>
      <div class="pz-mine ${rolling ? 'rolling' : ''}">${mine.map(x => die(x, colors[me], 64)).join('')}</div></div>
    ${controls}${reveal}</div>${side}</div>`;

  if (!myTurn) return;
  const slider = el.querySelector('#pq');
  const pads = [...el.querySelectorAll('[data-f]')];
  // Garde le curseur et le pavé cohérents avec les règles de surenchère.
  const update = () => {
    q = +slider.value;
    el.querySelector('#pqv').textContent = q;
    for (const b of pads) {
      const x = +b.dataset.f;
      b.disabled = !isRaise(bid, [q, x], palifico) || (palifico && bid && x !== bid.f);
      b.classList.toggle('sel', x === f);
    }
    const ok = isRaise(bid, [q, f], palifico) && !(palifico && bid && f !== bid.f);
    const btn = el.querySelector('#pbid');
    btn.disabled = !ok;
    btn.innerHTML = `${t('bidOf', { q })} ${die(f, colors[me], 24)}`;
  };
  slider.oninput = update;
  pads.forEach(b => (b.onclick = () => { f = +b.dataset.f; update(); }));
  update();
  el.querySelector('#pbid').onclick = () => play({ bid: [q, f] });
  if (bid) {
    el.querySelector('#pdudo').onclick = () => play('dudo');
    el.querySelector('#pcalza').onclick = () => play('calza');
  }
}

export const seat = (s, i) => `🎲 ${s.dice[i].length}`;

Object.assign(strings.fr, { h_bid: '{name} annonce {q} × {f}', h_call: '{name} crie {act} sur {q} × {f} : il y en avait {n}', h_lose: '{name} perd un dé', h_gain: '{name} regagne un dé' });
Object.assign(strings.en, { h_bid: '{name} bids {q} × {f}', h_call: '{name} calls {act} on {q} × {f}: there were {n}', h_lose: '{name} loses a die', h_gain: '{name} gets a die back' });
const FACE = f => (f === 1 ? '🃏' : '⚀⚁⚂⚃⚄⚅'[f - 1]);
export function describe(b, p, mv, a) {
  if (Array.isArray(mv?.bid)) return { k: 'h_bid', a: { q: mv.bid[0], f: FACE(mv.bid[1]) } };
  const L = a.last;
  return [{ k: 'h_call', a: { act: mv === 'dudo' ? 'Dudo' : 'Calza', q: L.bid.q, f: FACE(L.bid.f), n: L.actual } },
    L.loser != null ? { p: L.loser, k: 'h_lose' } : { p: L.gainer, k: 'h_gain' }];
}
export const center = s => (s.bid ? `<span>${s.bid.q} ×</span>${die(s.bid.f, '#ffffff', 34)}` : `🎲 ${s.dice.flat().length}`);
