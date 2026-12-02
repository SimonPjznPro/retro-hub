// Jeu de dames international (10×10) : prise obligatoire et majoritaire, dames volantes.
export const meta = {
  id: 'dames',
  name: { fr: 'Dames', en: 'Draughts' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 2,
  summary: { fr: 'Les dames internationales sur 10×10 : prises obligatoires, dames volantes.', en: 'International draughts on 10×10: mandatory captures, flying kings.' },
  rules: {
    fr: `<p>Plateau de 10×10, 20 pions chacun sur les cases foncées. Les Blancs commencent.</p>
      <p><b>Déplacement :</b> un pion avance d'une case en diagonale. Une <b>dame</b> se déplace d'autant de cases libres qu'elle veut en diagonale.</p>
      <p><b>Prise :</b> on saute par-dessus une pièce adverse vers la case libre juste derrière (un pion peut prendre en avant comme en arrière). On peut enchaîner plusieurs prises. La dame prend à distance.</p>
      <p><b>La prise est obligatoire</b>, et il faut choisir l'enchaînement qui prend le <b>plus</b> de pièces. Les pièces prises sont retirées à la fin du coup.</p>
      <p><b>Promotion :</b> un pion qui termine son coup sur la dernière rangée devient une dame.</p>
      <p><b>Fin :</b> un joueur sans pièce ou sans coup possible perd. Après 25 coups chacun sans prise ni mouvement de pion, la partie est nulle.</p>`,
    en: `<p>10×10 board, 20 men each on the dark squares. White moves first.</p>
      <p><b>Moving:</b> a man moves one square diagonally forward. A <b>king</b> moves any number of free squares diagonally.</p>
      <p><b>Capturing:</b> jump over an opposing piece to the free square right behind it (men capture forward and backward). Captures can be chained. Kings capture from a distance.</p>
      <p><b>Capturing is mandatory</b>, and you must choose the sequence that takes the <b>most</b> pieces. Captured pieces are removed at the end of the move.</p>
      <p><b>Promotion:</b> a man ending its move on the far row becomes a king.</p>
      <p><b>End:</b> a player with no pieces or no legal move loses. After 25 moves each with no capture and no man moved, the game is a draw.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><rect x="20" y="4" width="80" height="72" fill="#d7b899"/>
    <path d="M20 4h20v18H20zM60 4h20v18H60zM40 22h20v18H40zM80 22h20v18H80zM20 40h20v18H20zM60 40h20v18H60zM40 58h20v18H40zM80 58h20v18H80z" fill="#8d6e63"/>
    <circle cx="30" cy="49" r="8" fill="#fafafa" stroke="#0006" stroke-width="2"/><circle cx="70" cy="13" r="8" fill="#333"/><circle cx="50" cy="31" r="8" fill="#333"/><circle cx="90" cy="67" r="8" fill="#fafafa" stroke="#0006" stroke-width="2"/></svg>`,
};

export const strings = {
  fr: { white: 'Blancs', black: 'Noirs', mustTake: 'Prise obligatoire !', badMove: 'Coup illégal', you: 'vous', yourTurn: 'À vous ({c})', turnOf: 'Au tour de {name} ({c})',
    h_move: '{name} joue {m}', h_take: '{name} prend {n} pièce(s) : {m}', h_king: '👑 {name} obtient une dame', pieces: 'pièces' },
  en: { white: 'White', black: 'Black', mustTake: 'Capture is mandatory!', badMove: 'Illegal move', you: 'you', yourTurn: 'Your turn ({c})', turnOf: "{name}'s turn ({c})",
    h_move: '{name} plays {m}', h_take: '{name} captures {n} piece(s): {m}', h_king: '👑 {name} gets a king', pieces: 'pieces' },
};

const S = 10, DIRS = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
const at = (r, c) => (r >= 0 && r < S && c >= 0 && c < S ? r * S + c : -1);
const mineOf = (v, p) => v != null && v !== 0 && (p === 0 ? v > 0 : v < 0);
export const num = i => Math.floor(i / S) * 5 + Math.floor((i % S) / 2) + 1; // numérotation officielle 1..50

export function setup() {
  const board = Array(S * S).fill(null);
  for (let i = 0; i < S * S; i++) {
    const r = Math.floor(i / S), c = i % S;
    if ((r + c) % 2 === 1) board[i] = r < 4 ? -1 : r > 5 ? 1 : null;
  }
  return { board, turn: 0, quiet: 0, last: null, winner: null };
}

// Tous les enchaînements de prise depuis `from` (les pièces prises restent en place jusqu'à la fin du coup).
function captures(board, from, p) {
  const king = Math.abs(board[from]) === 2, out = [];
  const b = [...board]; b[from] = null;
  const rec = (pos, taken, path) => {
    let more = false;
    const r0 = Math.floor(pos / S), c0 = pos % S;
    for (const [dr, dc] of DIRS) {
      let r = r0 + dr, c = c0 + dc;
      if (king) while (at(r, c) >= 0 && b[at(r, c)] == null) { r += dr; c += dc; }
      const mid = at(r, c);
      if (mid < 0 || !b[mid] || mineOf(b[mid], p) || taken.includes(mid)) continue;
      let lr = r + dr, lc = c + dc;
      while (at(lr, lc) >= 0 && b[at(lr, lc)] == null) {
        const land = at(lr, lc);
        more = true;
        rec(land, [...taken, mid], [...path, land]);
        if (!king) break;
        lr += dr; lc += dc;
      }
    }
    if (!more && taken.length) out.push({ from, to: pos, path, taken });
  };
  rec(from, [], []);
  return out;
}

export function legalMoves(s, p = s.turn) {
  const own = s.board.flatMap((v, i) => (mineOf(v, p) ? [i] : []));
  const caps = own.flatMap(i => captures(s.board, i, p));
  if (caps.length) { const max = Math.max(...caps.map(m => m.taken.length)); return caps.filter(m => m.taken.length === max); }
  const out = [], fwd = p === 0 ? -1 : 1;
  for (const i of own) {
    const king = Math.abs(s.board[i]) === 2, r0 = Math.floor(i / S), c0 = i % S;
    for (const [dr, dc] of DIRS) {
      if (!king && dr !== fwd) continue;
      let r = r0 + dr, c = c0 + dc;
      while (at(r, c) >= 0 && s.board[at(r, c)] == null) { out.push({ from: i, to: at(r, c), path: [at(r, c)], taken: [] }); if (!king) break; r += dr; c += dc; }
    }
  }
  return out;
}

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  // shortcut: deux enchaînements différents avec mêmes départ et arrivée -> le premier est joué ; ajouter le choix du chemin si besoin.
  const m = legalMoves(state, p).find(x => x.from === mv?.from && x.to === mv?.to);
  if (!m) throw new Error('badMove');
  const board = [...state.board], v = board[m.from];
  board[m.from] = null;
  m.taken.forEach(i => (board[i] = null));
  const row = Math.floor(m.to / S), promote = Math.abs(v) === 1 && row === (p === 0 ? 0 : S - 1);
  board[m.to] = promote ? v * 2 : v;
  const quiet = Math.abs(v) === 2 && !m.taken.length ? state.quiet + 1 : 0;
  const s = { board, turn: 1 - p, quiet, last: { from: m.from, to: m.to, taken: m.taken, promote }, winner: null };
  if (!legalMoves(s).length) s.winner = p;
  else if (quiet >= 50) s.winner = 'draw';
  return s;
}

export function bot(s, p) {
  const ms = legalMoves(s, p);
  const prom = ms.filter(m => Math.abs(s.board[m.from]) === 1 && Math.floor(m.to / S) === (p === 0 ? 0 : S - 1));
  const pick = (prom.length ? prom : ms)[Math.floor(Math.random() * (prom.length || ms.length))];
  return { from: pick.from, to: pick.to };
}

const color = (p, t) => t(p === 0 ? 'white' : 'black');
export function status(s, { me, t, players, colors }) {
  const must = s.turn === me && legalMoves(s).some(m => m.taken.length) ? ` — <b>${t('mustTake')}</b>` : '';
  return (s.turn === me ? `<b>${t('yourTurn', { c: color(me, t) })}</b>`
    : t('turnOf', { name: `<span style="color:${colors[s.turn]}">●</span> ${String(players[s.turn]?.name ?? '?').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}`, c: color(s.turn, t) })) + must;
}
const count = (s, p) => s.board.filter(v => mineOf(v, p)).length;
export const seat = (s, i, t) => `${i === 0 ? '⚪' : '⚫'} ${count(s, i)} ${t('pieces')}`;
export const center = s => `⚪ ${count(s, 0)} · ⚫ ${count(s, 1)}`;

export function describe(b, p, mv, a) {
  const L = a.last, m = num(L.from) + (L.taken.length ? '×' : '-') + num(L.to);
  return [{ k: L.taken.length ? 'h_take' : 'h_move', a: { m, n: L.taken.length } }, ...(L.promote ? [{ k: 'h_king' }] : [])];
}

const CSS = `
  .dm-wrap { display:flex; justify-content:center; }
  .dm { display:grid; grid-template-columns:repeat(10,1fr); width:min(100%,560px); aspect-ratio:1; border:8px solid #5d4037; border-radius:8px; box-shadow:0 6px 18px #0005; }
  .dm button { padding:0; border:none; border-radius:0; aspect-ratio:1; display:grid; place-items:center; background:#efdcc0; position:relative; }
  .dm button.dark { background:#8d6e63; }
  .dm button.last { box-shadow:inset 0 0 0 4px #fdd83599; }
  .dm button.sel { box-shadow:inset 0 0 0 4px var(--accent); }
  .dm button.dest::after { content:''; width:30%; height:30%; border-radius:50%; background:#fdd835cc; position:absolute; }
  .dm button.can .pc2 { outline:3px solid #fdd835; }
  .dm button:disabled { opacity:1; cursor:default; }
  .pc2 { width:78%; height:78%; border-radius:50%; display:grid; place-items:center; font-size:1.1em; box-shadow:0 3px 0 #0006, inset 0 0 0 4px #0002; }
  .pc2.w { background:radial-gradient(circle at 35% 35%,#fff,#ddd); } .pc2.b { background:radial-gradient(circle at 35% 35%,#666,#222); }
  .pc2.new { animation:dm-in .35s ease-out; }
  @keyframes dm-in { 0% { transform:scale(.4); opacity:.3 } 70% { transform:scale(1.12) } 100% { transform:none } }
  .dm .gone { width:60%; height:60%; border-radius:50%; background:#e5393588; animation:dm-gone .8s ease-out forwards; }
  @keyframes dm-gone { to { transform:scale(0); opacity:0 } }
`;

let sel = null;

export function render(s, el, { me, play }) {
  const mine = s.turn === me && s.winner == null;
  const ms = mine ? legalMoves(s) : [];
  if (sel != null && !ms.some(m => m.from === sel)) sel = null;
  const dests = ms.filter(m => m.from === sel).map(m => m.to);
  const order = [...Array(S * S).keys()];
  if (me === 1) order.reverse(); // chacun voit ses pièces en bas
  const cells = order.map(i => {
    const v = s.board[i], dark = (Math.floor(i / S) + (i % S)) % 2 === 1;
    const can = ms.some(m => m.from === i), dest = dests.includes(i);
    const piece = v ? `<span class="pc2 ${v > 0 ? 'w' : 'b'} ${s.last?.to === i ? 'new' : ''}">${Math.abs(v) === 2 ? '👑' : ''}</span>`
      : s.last?.taken.includes(i) ? '<span class="gone"></span>' : '';
    return `<button data-i="${i}" class="${dark ? 'dark' : ''} ${can ? 'can' : ''} ${dest ? 'dest' : ''} ${sel === i ? 'sel' : ''} ${s.last && (s.last.from === i || s.last.to === i) ? 'last' : ''}"
      ${can || dest ? '' : 'disabled'} aria-label="${dark ? num(i) : ''}">${piece}</button>`;
  }).join('');
  el.innerHTML = `<style>${CSS}</style><div class="dm-wrap"><div class="dm">${cells}</div></div>`;
  el.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => {
    const i = +b.dataset.i;
    if (dests.includes(i)) { const from = sel; sel = null; play({ from, to: i }); }
    else { sel = i; render(s, el, { me, play }); }
  }));
}
