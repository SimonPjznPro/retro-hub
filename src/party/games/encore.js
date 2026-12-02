// Encore ! : piochez des cartes pour marquer des points, mais un nombre en double et la manche est perdue.
export const meta = {
  id: 'encore',
  name: { fr: 'Encore !', en: 'Encore!' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: {
    fr: 'Stop ou encore : piochez sans tirer deux fois le même nombre. Premier à 200 points.',
    en: 'Push your luck: draw cards without a duplicate number. First to 200 points.',
  },
  rules: {
    fr: `<p><b>Le paquet (94 cartes) :</b> des nombres de 0 à 12, autant d'exemplaires que leur valeur (douze 12, onze 11… un 1, et un seul 0). Plus les bonus +2, +4, +6, +8, +10 et ×2, et 9 cartes action : 3 🛑 Bloque, 3 🃏 Pioche ! et 3 🛡️ Seconde chance.</p>
      <p><b>À votre tour :</b> piochez une carte (« Encore ! ») ou arrêtez-vous (« Stop ») pour garder vos points de la manche.</p>
      <p><b>Doublon :</b> si vous piochez un nombre que vous avez déjà, vous perdez la manche (0 point).</p>
      <p><b>🛡️ Seconde chance :</b> elle vous protège une fois : contre un doublon (il est défaussé avec elle) ou contre un Bloque. Une seule à la fois ; la deuxième est défaussée.</p>
      <p><b>🛑 Bloque :</b> choisissez un joueur encore en jeu (vous compris) : il s'arrête immédiatement et garde ses points.</p>
      <p><b>🃏 Pioche ! :</b> choisissez un joueur encore en jeu (vous compris) : il pioche 3 cartes d'affilée. Les cartes action tirées ainsi sont jouées ensuite.</p>
      <p><b>Score de la manche :</b> la somme de vos nombres (doublée avec ×2), plus vos bonus +2 à +10.</p>
      <p>La manche finit quand plus personne ne pioche. Le premier joueur à atteindre 200 points en fin de manche gagne (le plus haut score en cas d'égalité de dépassement).</p>`,
    en: `<p><b>The deck (94 cards):</b> numbers 0 to 12, as many copies as their value (twelve 12s, eleven 11s… one 1, and a single 0). Plus bonuses +2, +4, +6, +8, +10 and ×2, and 9 action cards: 3 🛑 Freeze, 3 🃏 Draw Three and 3 🛡️ Second chance.</p>
      <p><b>On your turn:</b> draw a card ("Encore!") or stop ("Stop") to bank your round points.</p>
      <p><b>Duplicate:</b> if you draw a number you already have, you lose the round (0 points).</p>
      <p><b>🛡️ Second chance:</b> protects you once: against a duplicate (both are discarded) or against a Freeze. Only one at a time; a second one is discarded.</p>
      <p><b>🛑 Freeze:</b> pick a player still in the round (you included): they stop at once and bank their points.</p>
      <p><b>🃏 Draw Three:</b> pick a player still in the round (you included): they draw 3 cards in a row. Action cards drawn that way are played afterwards.</p>
      <p><b>Round score:</b> the sum of your numbers (doubled with ×2), plus your +2 to +10 bonuses.</p>
      <p>The round ends when nobody is drawing anymore. The first player at 200 points at the end of a round wins (highest score if several pass it).</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><g stroke="#0004" stroke-width="2">
    <rect x="14" y="14" width="36" height="52" rx="6" fill="#e53935" transform="rotate(-12 32 40)"/>
    <rect x="42" y="10" width="36" height="52" rx="6" fill="#1e88e5"/>
    <rect x="70" y="14" width="36" height="52" rx="6" fill="#43a047" transform="rotate(12 88 40)"/></g>
    <text x="60" y="46" font-size="24" font-weight="700" text-anchor="middle" fill="#fff">7</text></svg>`,
};

export const strings = {
  fr: {
    draw: 'Encore ! (piocher)', stop: 'Stop', deck: 'Pioche', round: 'Manche {n}', target: 'Choisissez qui subit {card}',
    waitTarget: '{name} choisit une cible pour {card}', yourTurn: 'À vous : encore ou stop ?', turnOf: 'Au tour de {name}',
    in: 'en jeu', stopped: 'arrêté', frozen: 'bloqué', bust: 'perdu', points: 'pts', thisRound: 'Manche', total: 'Total',
    prevRound: 'Manche précédente', badTarget: 'Cible invalide', freeze: 'Bloque', flip3: 'Pioche !', chance: 'Seconde chance',
    t_bust: '💥 {who} : doublon de {c} !', t_saved: '🛡️ {who} est sauvé du doublon de {c}', t_shield: '🛡️ {who} résiste au Bloque',
    t_frozen: '🛑 {who} est bloqué', t_flip3: '🃏 {who} doit piocher 3 cartes', t_extra: '🛡️ {who} a déjà une Seconde chance', t_stop: '✋ {who} s\'arrête',
  },
  en: {
    draw: 'Encore! (draw)', stop: 'Stop', deck: 'Deck', round: 'Round {n}', target: 'Choose who gets {card}',
    waitTarget: '{name} is choosing a target for {card}', yourTurn: 'Your turn: draw or stop?', turnOf: "{name}'s turn",
    in: 'in', stopped: 'stopped', frozen: 'frozen', bust: 'bust', points: 'pts', thisRound: 'Round', total: 'Total',
    prevRound: 'Previous round', badTarget: 'Invalid target', freeze: 'Freeze', flip3: 'Draw Three', chance: 'Second chance',
    t_bust: '💥 {who}: duplicate {c}!', t_saved: '🛡️ {who} is saved from a duplicate {c}', t_shield: '🛡️ {who} resists the Freeze',
    t_frozen: '🛑 {who} is frozen', t_flip3: '🃏 {who} must draw 3 cards', t_extra: '🛡️ {who} already has a Second chance', t_stop: '✋ {who} stops',
  },
};

const MODS = ['+2', '+4', '+6', '+8', '+10', 'x2'];
const ACTIONS = ['freeze', 'flip3']; // cartes qui ciblent un joueur
const WIN = 200;

const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function deck() {
  const d = [0];
  for (let v = 1; v <= 12; v++) for (let k = 0; k < v; k++) d.push(v);
  return [...d, ...MODS, ...Array(3).fill('freeze'), ...Array(3).fill('flip3'), ...Array(3).fill('chance')];
}

export function score(hand) {
  const sum = hand.filter(c => typeof c === 'number').reduce((a, b) => a + b, 0);
  return sum * (hand.includes('x2') ? 2 : 1) + hand.filter(c => c[0] === '+').reduce((a, c) => a + Number(c.slice(1)), 0);
}

export function setup(n) {
  return {
    n, scores: Array(n).fill(0), deck: shuffle(deck()), discard: [], round: 1, start: 0, turn: 0,
    hands: Array.from({ length: n }, () => []), status: Array(n).fill('in'), pending: [], seq: 0, log: [], prev: null, winner: null,
  };
}

const active = s => s.status.flatMap((st, i) => (st === 'in' ? [i] : []));
const say = (s, e) => { s.log.push({ id: ++s.seq, ...e }); if (s.log.length > 8) s.log.shift(); };
const useChance = (s, p) => { s.hands[p].splice(s.hands[p].indexOf('chance'), 1); s.discard.push('chance'); };

// p pioche une carte et en subit l'effet.
function take(s, p) {
  if (!s.deck.length) s.deck = shuffle(s.discard.splice(0));
  const c = s.deck.pop();
  const h = s.hands[p];
  if (c === undefined) s.status[p] = 'stop'; // tout le paquet est sur la table
  else if (typeof c === 'number' && h.includes(c)) {
    if (h.includes('chance')) { useChance(s, p); s.discard.push(c); say(s, { p, k: 'saved', c }); }
    else { h.push(c); s.status[p] = 'bust'; say(s, { p, k: 'bust', c }); }
  } else if (c === 'chance' && h.includes('chance')) { s.discard.push(c); say(s, { p, k: 'extra' }); }
  else if (ACTIONS.includes(c)) s.pending.push({ p, c });
  else h.push(c);
}

function act(s, { p, c }, target) {
  s.discard.push(c);
  if (c === 'freeze') {
    if (s.hands[target].includes('chance')) { useChance(s, target); say(s, { p: target, k: 'shield' }); }
    else { s.status[target] = 'frozen'; say(s, { p: target, k: 'frozen' }); }
  } else {
    say(s, { p: target, k: 'flip3' });
    for (let k = 0; k < 3 && s.status[target] === 'in'; k++) take(s, target);
  }
}

function endRound(s) {
  const gains = s.hands.map((h, i) => (s.status[i] === 'bust' ? 0 : score(h)));
  gains.forEach((g, i) => (s.scores[i] += g));
  s.prev = { hands: s.hands, status: s.status, gains };
  const best = Math.max(...s.scores);
  if (best >= WIN) { s.winner = s.scores.indexOf(best); return; }
  s.discard.push(...s.hands.flat());
  s.hands = s.hands.map(() => []);
  s.status = s.status.map(() => 'in');
  s.round++;
  s.start = (s.start + 1) % s.n;
  s.turn = s.start;
}

// Joue les cartes action en attente (cible forcée s'il n'y a qu'un choix), puis passe au joueur suivant.
function settle(s) {
  while (s.pending.length) {
    const live = active(s);
    if (live.length > 1) return; // le joueur doit choisir sa cible
    const a = s.pending.shift();
    if (live.length) act(s, a, live[0]); else s.discard.push(a.c);
  }
  if (!active(s).length) return endRound(s);
  do s.turn = (s.turn + 1) % s.n; while (s.status[s.turn] !== 'in');
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (s.pending.length) {
    if (p !== s.pending[0].p) throw new Error('notYourTurn');
    if (!Number.isInteger(mv?.target) || s.status[mv.target] !== 'in') throw new Error('badTarget');
    act(s, s.pending.shift(), mv.target);
  } else {
    if (p !== s.turn) throw new Error('notYourTurn');
    if (mv === 'stop') { s.status[p] = 'stop'; say(s, { p, k: 'stop' }); }
    else if (mv === 'draw') take(s, p);
    else throw new Error('badMove');
  }
  settle(s);
  return s;
}

export const waitingFor = s => [s.pending.length ? s.pending[0].p : s.turn];

export const view = s => ({ ...s, deck: s.deck.length, discard: s.discard.length }); // ordre du paquet secret

export function bot(s, p) {
  if (s.pending.length) {
    const c = s.pending[0].c, others = active(s).filter(i => i !== p);
    // Bloque : l'adversaire le plus menaçant ; Pioche ! : celui qui a le plus de cartes (risque de doublon).
    const key = i => (c === 'freeze' ? s.scores[i] + score(s.hands[i]) : s.hands[i].length);
    return { target: others.length ? others.reduce((a, b) => (key(b) > key(a) ? b : a)) : p };
  }
  const h = s.hands[p];
  return h.includes('chance') || (score(h) < 25 && s.scores[p] + score(h) < WIN) ? 'draw' : 'stop';
}

export function status(s, { me, t, players, colors }) {
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const head = t('round', { n: s.round }) + ' — ';
  if (s.pending.length) {
    const { p, c } = s.pending[0];
    return head + (p === me ? `<b>${t('target', { card: t(c) })}</b>` : t('waitTarget', { name: name(p), card: t(c) }));
  }
  return head + (s.turn === me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: name(s.turn) }));
}

const ICON = { freeze: '🛑', flip3: '🃏', chance: '🛡️' };
function card(c, cls = '', style = '') {
  const label = typeof c === 'number' ? c : c === 'x2' ? '×2' : ICON[c] ?? c;
  const bg = typeof c === 'number' ? `hsl(${c * 28} 65% 42%)` : c === 'x2' || c[0] === '+' ? '#37474f' : '#eceff1';
  return `<span class="ec-card ${cls}" style="background:${bg};${style}">${label}</span>`;
}

const CSS = `
  .ec { display:grid; grid-template-columns:1fr 230px; gap:16px; align-items:start; position:relative; }
  @media (max-width:700px) { .ec { grid-template-columns:1fr; } }
  .ec-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .ec-row { display:flex; align-items:center; gap:10px; padding:8px; border-radius:10px; border-left:6px solid; margin-bottom:8px; flex-wrap:wrap; }
  .ec-row.turn { background:#8882; outline:2px solid var(--accent); }
  .ec-row.bust { opacity:.45; }
  .ec-row .who { min-width:110px; font-weight:600; }
  .ec-row .tag { font-size:.8rem; padding:2px 8px; border-radius:10px; background:#8883; }
  .ec-row .pts { margin-left:auto; font-weight:700; font-size:1.2rem; }
  .ec-hand { display:flex; gap:6px; flex-wrap:wrap; }
  .ec-card { display:inline-flex; align-items:center; justify-content:center; width:42px; height:58px; border-radius:7px; color:#fff;
    font-weight:800; font-size:1.3rem; border:2px solid #0003; box-shadow:0 2px 4px #0003; text-shadow:0 1px 2px #0006; }
  .ec-card.small { width:26px; height:36px; font-size:.85rem; border-radius:5px; }
  .ec-card.new { animation:ec-flip .5s ease-out backwards; }
  .ec-card.dup { outline:3px solid #e53935; outline-offset:1px; }
  @keyframes ec-flip { 0% { transform:rotateY(90deg) translateY(-20px); opacity:0 } 100% { transform:none; opacity:1 } }
  .ec-act { display:flex; gap:10px; flex-wrap:wrap; }
  .ec-act button { font-size:1.1rem; padding:10px 18px; }
  .ec-side .pl { display:flex; align-items:center; gap:6px; padding:5px 6px; }
  .ec-side .pl b { margin-left:auto; }
  .ec-bar { height:6px; background:#8883; border-radius:3px; margin:0 6px 6px; overflow:hidden; }
  .ec-bar i { display:block; height:100%; }
  .ec-toasts { position:absolute; left:50%; top:0; transform:translateX(-50%); display:flex; flex-direction:column; gap:6px; align-items:center; pointer-events:none; z-index:2; }
  .ec-toast { background:#000c; color:#fff; padding:6px 14px; border-radius:20px; font-weight:600; animation:ec-pop 1.8s ease-out forwards; white-space:nowrap; }
  @keyframes ec-pop { 0% { transform:scale(.5); opacity:0 } 12% { transform:scale(1.1); opacity:1 } 20% { transform:scale(1) } 80% { opacity:1 } 100% { opacity:0; transform:translateY(-10px) } }
`;

let seen = { round: null, lens: [] }, lastSeq = 0; // cartes déjà affichées (animation des nouvelles)

export function render(s, el, { me, play, t, players, colors }) {
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const shown = s.round === seen.round ? seen.lens : [];
  const over = s.winner != null;
  const hands = over ? s.prev.hands : s.hands, stat = over ? s.prev.status : s.status;
  const hand = (h, i) => h.map((c, k) => {
    const isNew = !over && k >= (shown[i] ?? 0);
    const dup = stat[i] === 'bust' && k === h.length - 1;
    return card(c, `${isNew ? 'new' : ''} ${dup ? 'dup' : ''}`, isNew ? `animation-delay:${(k - (shown[i] ?? 0)) * 0.3}s` : '');
  }).join('');

  const rows = hands.map((h, i) => `<div class="ec-row ${!over && i === waitingFor(s)[0] ? 'turn' : ''} ${stat[i] === 'bust' ? 'bust' : ''}" style="border-color:${colors[i]}">
      <span class="who">${name(i)}</span><span class="tag">${t({ in: 'in', stop: 'stopped', frozen: 'frozen', bust: 'bust' }[stat[i]])}</span>
      <div class="ec-hand">${hand(h, i)}</div>
      <span class="pts">${stat[i] === 'bust' ? '💥 0' : score(h)}</span></div>`).join('');

  let controls = '';
  if (!over && s.pending.length && s.pending[0].p === me) {
    const c = s.pending[0].c;
    controls = `<p>${card(c, 'small')} <b>${t('target', { card: t(c) })}</b></p><div class="ec-act">${active(s).map(i =>
      `<button data-target="${i}" style="border:3px solid ${colors[i]}">${name(i)}</button>`).join('')}</div>`;
  } else if (!over && !s.pending.length && s.turn === me) {
    controls = `<div class="ec-act"><button class="primary" data-mv="draw">🃏 ${t('draw')}</button><button data-mv="stop">✋ ${t('stop')}</button></div>`;
  }

  const prev = !over && s.prev ? `<div class="ec-box"><h3 style="margin-top:0">${t('prevRound')}</h3>${s.prev.hands.map((h, i) =>
    `<div style="margin:4px 0">${name(i)} : ${h.map(c => card(c, 'small')).join(' ')} → <b>${s.prev.status[i] === 'bust' ? '💥 0' : '+' + s.prev.gains[i]}</b></div>`).join('')}</div>` : '';

  const max = Math.max(WIN, ...s.scores);
  el.innerHTML = `<style>${CSS}</style><div class="ec"><div class="ec-toasts"></div><div>
      <div class="ec-box">${rows}</div>
      ${controls ? `<div class="ec-box">${controls}</div>` : ''}${prev}</div>
    <div class="ec-side ec-box"><h3 style="margin-top:0">${t('total')} (/${WIN})</h3>
      ${s.scores.map((sc, i) => `<div class="pl">${name(i)}<b>${sc}</b></div><div class="ec-bar"><i style="width:${(100 * sc) / max}%;background:${colors[i]}"></i></div>`).join('')}
      <p style="margin-bottom:0">${t('deck')} : ${typeof s.deck === 'number' ? s.deck : s.deck.length} 🂠</p></div></div>`;

  el.querySelectorAll('[data-mv]').forEach(b => (b.onclick = () => play(b.dataset.mv)));
  el.querySelectorAll('[data-target]').forEach(b => (b.onclick = () => play({ target: +b.dataset.target })));

  seen = { round: s.round, lens: s.hands.map(h => h.length) };
  const fresh = s.log.filter(e => e.id > lastSeq);
  lastSeq = s.seq;
  const box = el.querySelector('.ec-toasts');
  fresh.slice(-4).forEach((e, k) => setTimeout(() => {
    if (!box.isConnected) return;
    const d = document.createElement('div');
    d.className = 'ec-toast';
    d.textContent = t('t_' + e.k, { who: players[e.p]?.name ?? '?', c: e.c }); // textContent : pas d'injection via les pseudos
    box.append(d);
    setTimeout(() => d.remove(), 1900);
  }, k * 500));
}

export const seat = (s, i) => `${s.scores[i]} pts · ${s.status[i] === 'bust' ? '💥' : s.status[i] === 'in' ? '🃏 ' + s.hands[i].length : '✋'}`;

Object.assign(strings.fr, { h_got: '{name} pioche {c}', h_target: '{name} vise {other}', h_gain: '{name} marque {n} points' });
Object.assign(strings.en, { h_got: '{name} draws {c}', h_target: '{name} targets {other}', h_gain: '{name} scores {n} points' });
const ctext = c => (typeof c === 'number' ? c : c === 'x2' ? '×2' : ICON[c] ?? c);
export function describe(b, p, mv, a) {
  const out = mv?.target != null ? [{ k: 'h_target', a: { o: mv.target } }] : [];
  // Cartes arrivées sur la table pendant ce coup (même manche), puis effets du journal.
  if (a.round === b.round && a.winner == null) a.hands.forEach((h, i) => h.slice(b.hands[i].length).forEach(c => out.push({ p: i, k: 'h_got', a: { c: ctext(c) } })));
  for (const e of a.log.filter(e => e.id > b.seq)) out.push({ p: e.p, k: 't_' + e.k, a: { c: e.c } });
  if (a.round !== b.round || a.winner != null) a.prev.gains.forEach((n, i) => out.push({ p: i, k: 'h_gain', a: { n } }));
  return out;
}
export const center = s => `🂠 ${typeof s.deck === 'number' ? s.deck : s.deck.length}`;
