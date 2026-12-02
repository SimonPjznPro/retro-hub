// Échecs : règles complètes (roque, prise en passant, promotion, échec et mat, pat, règle des 50 coups).
export const meta = {
  id: 'echecs',
  name: { fr: 'Échecs', en: 'Chess' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 2,
  summary: { fr: 'Le roi des jeux de stratégie : mettez le roi adverse échec et mat.', en: 'The king of strategy games: checkmate the opposing king.' },
  rules: {
    fr: `<p>Les Blancs (premier joueur) commencent. Chaque pièce a son déplacement : le roi d'une case, la dame en ligne et en diagonale, la tour en ligne, le fou en diagonale, le cavalier en « L » (il saute), le pion avance d'une case (deux au premier coup) et prend en diagonale.</p>
      <p><b>Coups spéciaux :</b> le <b>roque</b> (roi et tour n'ont pas bougé, cases libres et non attaquées), la <b>prise en passant</b>, et la <b>promotion</b> d'un pion arrivé au bout (dame, tour, fou ou cavalier).</p>
      <p>On ne peut jamais laisser son roi en échec. <b>Échec et mat</b> = victoire. Plus de coup légal sans être en échec = <b>pat</b> (nulle). Nulle aussi après 50 coups chacun sans prise ni mouvement de pion, ou s'il ne reste pas assez de matériel pour mater.</p>`,
    en: `<p>White (first player) moves first. Each piece moves its own way: king one square, queen in lines and diagonals, rook in lines, bishop diagonally, knight in an "L" (it jumps), pawn one square forward (two on its first move) and captures diagonally.</p>
      <p><b>Special moves:</b> <b>castling</b> (king and rook unmoved, squares empty and not attacked), <b>en passant</b>, and <b>promotion</b> of a pawn reaching the far side (queen, rook, bishop or knight).</p>
      <p>You may never leave your king in check. <b>Checkmate</b> = win. No legal move while not in check = <b>stalemate</b> (draw). Also a draw after 50 moves each with no capture or pawn move, or with too little material to mate.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><rect x="20" y="4" width="80" height="72" fill="#eeeed2"/>
    <path d="M40 4h20v18H40zM80 4h20v18H80zM20 22h20v18H20zM60 22h20v18H60zM40 40h20v18H40zM80 40h20v18H80zM20 58h20v18H20zM60 58h20v18H60z" fill="#769656"/>
    <text x="50" y="56" font-size="40" text-anchor="middle" fill="#fff" stroke="#000" stroke-width="1.5">♚</text><text x="82" y="38" font-size="34" text-anchor="middle">♞</text></svg>`,
};

export const strings = {
  fr: { white: 'Blancs', black: 'Noirs', check: 'Échec !', you: 'vous', yourTurn: 'À vous ({c})', turnOf: 'Au tour de {name} ({c})', promo: 'Promotion :', badMove: 'Coup illégal',
    stalemate: 'Pat : match nul', fifty: 'Nulle (50 coups)', material: 'Nulle (matériel insuffisant)', mate: 'Échec et mat !',
    h_move: '{name} joue {m}', h_mate: '♚ Échec et mat !', h_draw: '🤝 {r}' },
  en: { white: 'White', black: 'Black', check: 'Check!', you: 'you', yourTurn: 'Your turn ({c})', turnOf: "{name}'s turn ({c})", promo: 'Promotion:', badMove: 'Illegal move',
    stalemate: 'Stalemate: draw', fifty: 'Draw (50 moves)', material: 'Draw (insufficient material)', mate: 'Checkmate!',
    h_move: '{name} plays {m}', h_mate: '♚ Checkmate!', h_draw: '🤝 {r}' },
};

const sideOf = pc => (pc ? (pc === pc.toUpperCase() ? 0 : 1) : null);
const on = (r, c) => (r >= 0 && r < 8 && c >= 0 && c < 8 ? r * 8 + c : -1);
const N_ = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const K_ = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const ROOK = [[-1, 0], [1, 0], [0, -1], [0, 1]], BISHOP = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
export const sq = i => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));

export function setup() {
  const back = 'rnbqkbnr';
  const board = Array(64).fill(null);
  for (let c = 0; c < 8; c++) { board[c] = back[c]; board[8 + c] = 'p'; board[48 + c] = 'P'; board[56 + c] = back[c].toUpperCase(); }
  return { board, turn: 0, castle: 'KQkq', ep: null, half: 0, last: null, check: false, reason: null, winner: null };
}

// La case est-elle attaquée par le camp `by` ?
export function attacked(board, i, by) {
  const r = Math.floor(i / 8), c = i % 8, is = (j, t) => j >= 0 && board[j] && sideOf(board[j]) === by && t.includes(board[j].toUpperCase());
  const pr = by === 0 ? r + 1 : r - 1; // un pion blanc attaque vers le haut, donc depuis la rangée du dessous
  if (is(on(pr, c - 1), 'P') || is(on(pr, c + 1), 'P')) return true;
  if (N_.some(([dr, dc]) => is(on(r + dr, c + dc), 'N')) || K_.some(([dr, dc]) => is(on(r + dr, c + dc), 'K'))) return true;
  const ray = (dirs, t) => dirs.some(([dr, dc]) => {
    let rr = r + dr, cc = c + dc;
    while (on(rr, cc) >= 0) { const j = on(rr, cc); if (board[j]) return is(j, t); rr += dr; cc += dc; }
    return false;
  });
  return ray(ROOK, 'RQ') || ray(BISHOP, 'BQ');
}
const kingAt = (board, p) => board.findIndex(x => x === (p === 0 ? 'K' : 'k'));

function pseudo(s, p) {
  const out = [], b = s.board, enemy = j => b[j] && sideOf(b[j]) !== p;
  for (let i = 0; i < 64; i++) {
    if (sideOf(b[i]) !== p) continue;
    const t = b[i].toUpperCase(), r = Math.floor(i / 8), c = i % 8;
    const add = to => {
      if (t === 'P' && (to < 8 || to >= 56)) for (const pr of 'QRBN') out.push({ from: i, to, promo: pr });
      else out.push({ from: i, to });
    };
    if (t === 'P') {
      const d = p === 0 ? -1 : 1, one = on(r + d, c);
      if (one >= 0 && !b[one]) { add(one); const two = on(r + 2 * d, c); if (r === (p === 0 ? 6 : 1) && !b[two]) out.push({ from: i, to: two }); }
      for (const dc of [-1, 1]) { const j = on(r + d, c + dc); if (j >= 0 && (enemy(j) || j === s.ep)) add(j); }
    } else if (t === 'N' || t === 'K') {
      for (const [dr, dc] of t === 'N' ? N_ : K_) { const j = on(r + dr, c + dc); if (j >= 0 && (!b[j] || enemy(j))) add(j); }
    } else {
      const dirs = t === 'R' ? ROOK : t === 'B' ? BISHOP : [...ROOK, ...BISHOP];
      for (const [dr, dc] of dirs) {
        let rr = r + dr, cc = c + dc;
        while (on(rr, cc) >= 0) { const j = on(rr, cc); if (b[j] && !enemy(j)) break; add(j); if (b[j]) break; rr += dr; cc += dc; }
      }
    }
  }
  // Roque : droits intacts, cases libres, roi pas en échec et ne traversant pas de case attaquée.
  const k = p === 0 ? 60 : 4, [KS, QS] = p === 0 ? ['K', 'Q'] : ['k', 'q'];
  if (b[k] === (p === 0 ? 'K' : 'k') && !attacked(b, k, 1 - p)) {
    if (s.castle.includes(KS) && !b[k + 1] && !b[k + 2] && !attacked(b, k + 1, 1 - p)) out.push({ from: k, to: k + 2 });
    if (s.castle.includes(QS) && !b[k - 1] && !b[k - 2] && !b[k - 3] && !attacked(b, k - 1, 1 - p)) out.push({ from: k, to: k - 2 });
  }
  return out;
}

function apply(s, m) {
  const b = [...s.board], pc = b[m.from], t = pc.toUpperCase(), p = sideOf(pc);
  const capture = b[m.to] || (t === 'P' && m.to === s.ep) ? (b[m.to] ?? (p === 0 ? 'p' : 'P')) : null;
  if (t === 'P' && m.to === s.ep) b[m.to + (p === 0 ? 8 : -8)] = null; // prise en passant
  b[m.to] = m.promo ? (p === 0 ? m.promo : m.promo.toLowerCase()) : pc;
  b[m.from] = null;
  if (t === 'K' && Math.abs(m.to - m.from) === 2) { // roque : la tour saute par-dessus le roi
    const [rf, rt] = m.to > m.from ? [m.from + 3, m.from + 1] : [m.from - 4, m.from - 1];
    b[rt] = b[rf]; b[rf] = null;
  }
  let castle = s.castle;
  const lose = (sqr, f) => { if (m.from === sqr || m.to === sqr) castle = castle.replace(f, ''); };
  if (t === 'K') castle = castle.replace(p === 0 ? /[KQ]/g : /[kq]/g, '');
  lose(63, 'K'); lose(56, 'Q'); lose(7, 'k'); lose(0, 'q');
  const ep = t === 'P' && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null;
  return { board: b, castle, ep, half: t === 'P' || capture ? 0 : s.half + 1, capture };
}

export function legalMoves(s, p = s.turn) {
  return pseudo(s, p).filter(m => !attacked(apply(s, m).board, kingAt(apply(s, m).board, p), 1 - p));
}

const insufficient = b => { const rest = b.filter(x => x && x.toUpperCase() !== 'K'); return rest.length === 0 || (rest.length === 1 && 'NB'.includes(rest[0].toUpperCase())); };

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  const promo = mv?.promo ?? 'Q';
  const m = legalMoves(state, p).find(x => x.from === mv?.from && x.to === mv?.to && (!x.promo || x.promo === promo));
  if (!m) throw new Error('badMove');
  const a = apply(state, m);
  // shortcut: pas de nulle par triple répétition ; garder l'historique des positions si besoin.
  const s = { board: a.board, turn: 1 - p, castle: a.castle, ep: a.ep, half: a.half, reason: null, winner: null,
    last: { from: m.from, to: m.to, pc: state.board[m.from], capture: a.capture, promo: m.promo ?? null } };
  s.check = attacked(s.board, kingAt(s.board, s.turn), p);
  if (!legalMoves(s).length) { s.winner = s.check ? p : 'draw'; s.reason = s.check ? 'mate' : 'stalemate'; }
  else if (s.half >= 100) { s.winner = 'draw'; s.reason = 'fifty'; }
  else if (insufficient(s.board)) { s.winner = 'draw'; s.reason = 'material'; }
  return s;
}

const VAL = { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 };
export function bot(s, p) {
  const ms = legalMoves(s, p);
  // Mat en un si possible, sinon la meilleure prise, sinon au hasard.
  const score = m => { const a = move(s, p, m); return (a.reason === 'mate' ? 1000 : 0) + (a.last.capture ? VAL[a.last.capture.toUpperCase()] * 10 : 0) + (m.promo === 'Q' ? 50 : 0) + Math.random() * 5; };
  const best = ms.reduce((a, m) => { const sc = score(m); return sc > a.sc ? { m, sc } : a; }, { m: ms[0], sc: -1 }).m;
  return { from: best.from, to: best.to, promo: best.promo };
}

const GLYPH = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟︎' }; // ︎ : le pion en glyphe texte, pas en emoji
const color = (p, t) => t(p === 0 ? 'white' : 'black');
export function status(s, { me, t, players, colors }) {
  const name = `<span style="color:${colors[s.turn]}">●</span> ${String(players[s.turn]?.name ?? '?').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`)}`;
  return (s.turn === me ? `<b>${t('yourTurn', { c: color(me, t) })}</b>` : t('turnOf', { name, c: color(s.turn, t) })) + (s.check ? ` — <b style="color:#e53935">${t('check')}</b>` : '');
}
export const seat = (s, i, t) => `${i === 0 ? '♔' : '♚'} ${color(i, t)}`;
export const center = s => (s.last ? `${GLYPH[s.last.pc.toUpperCase()]} ${sq(s.last.from)}→${sq(s.last.to)}` : '♟');

export function describe(b, p, mv, a) {
  const L = a.last;
  const m = `${GLYPH[L.pc.toUpperCase()]}${sq(L.from)}${L.capture ? '×' : '-'}${sq(L.to)}${L.promo ? '=' + GLYPH[L.promo] : ''}${a.reason === 'mate' ? '#' : a.check ? '+' : ''}`;
  const out = [{ k: 'h_move', a: { m } }];
  if (a.reason === 'mate') out.push({ p: null, k: 'h_mate' });
  else if (a.reason) out.push({ p: null, k: 'h_draw', a: { r: { fr: strings.fr[a.reason], en: strings.en[a.reason] } } });
  return out;
}

const CSS = `
  .ch-wrap { display:flex; flex-direction:column; align-items:center; gap:10px; }
  .ch { display:grid; grid-template-columns:repeat(8,1fr); width:min(100%,540px); aspect-ratio:1; border:8px solid #4e342e; border-radius:8px; box-shadow:0 6px 18px #0005; }
  .ch button { padding:0; border:none; border-radius:0; aspect-ratio:1; display:grid; place-items:center; background:#eeeed2; position:relative; font-size:clamp(1.4rem,5.4vw,2.6rem); line-height:1; }
  .ch button.dark { background:#769656; }
  .ch button.last { background-image:linear-gradient(#f6f66988,#f6f66988); }
  .ch button.sel { box-shadow:inset 0 0 0 4px var(--accent); }
  .ch button.dest::after { content:''; width:28%; height:28%; border-radius:50%; background:#0003; position:absolute; }
  .ch button.dest.cap::after { width:86%; height:86%; background:none; border:5px solid #0003; }
  .ch button.check { background-image:radial-gradient(#e53935,#e5393500 70%); }
  .ch button:disabled { opacity:1; cursor:default; }
  .ch .w { color:#fff; -webkit-text-stroke:1.5px #222; } .ch .b { color:#222; }
  .ch .new { animation:ch-in .35s ease-out; display:inline-block; }
  @keyframes ch-in { 0% { transform:scale(.5) translateY(-20px); opacity:.4 } 100% { transform:none; opacity:1 } }
  .ch-coord { position:absolute; left:3px; bottom:1px; font-size:.6rem; opacity:.6; }
  .ch-promo { display:flex; gap:8px; align-items:center; }
  .ch-promo button { font-size:2rem; padding:2px 12px; }
`;

let sel = null, promoFor = null;

export function render(s, el, opts) {
  const { me, play, t } = opts;
  const mine = s.turn === me && s.winner == null;
  const ms = mine ? legalMoves(s) : [];
  if (sel != null && !ms.some(m => m.from === sel)) sel = null;
  if (!mine) promoFor = null;
  const dests = ms.filter(m => m.from === sel).map(m => m.to);
  const order = [...Array(64).keys()];
  if (me === 1) order.reverse();
  const king = s.check ? kingAt(s.board, s.turn) : -1;
  const cells = order.map(i => {
    const pc = s.board[i], dark = (Math.floor(i / 8) + (i % 8)) % 2 === 1;
    const can = ms.some(m => m.from === i), dest = dests.includes(i);
    const glyph = pc ? `<span class="${sideOf(pc) === 0 ? 'w' : 'b'} ${s.last?.to === i ? 'new' : ''}">${GLYPH[pc.toUpperCase()]}</span>` : '';
    return `<button data-i="${i}" class="${dark ? 'dark' : ''} ${dest ? 'dest' : ''} ${dest && pc ? 'cap' : ''} ${sel === i ? 'sel' : ''} ${i === king ? 'check' : ''}
      ${s.last && (s.last.from === i || s.last.to === i) ? 'last' : ''}" ${can || dest ? '' : 'disabled'} aria-label="${sq(i)}">${glyph}
      ${(me === 1 ? i % 8 === 7 : i % 8 === 0) ? `<span class="ch-coord">${8 - Math.floor(i / 8)}</span>` : ''}</button>`;
  }).join('');
  const promo = promoFor ? `<div class="ch-promo"><b>${t('promo')}</b>${[...'QRBN'].map(x => `<button data-promo="${x}">${GLYPH[x]}</button>`).join('')}</div>` : '';
  el.innerHTML = `<style>${CSS}</style><div class="ch-wrap">${promo}<div class="ch">${cells}</div>${s.reason ? `<b>${t(s.reason)}</b>` : ''}</div>`;
  el.querySelectorAll('[data-i]').forEach(b => (b.onclick = () => {
    const i = +b.dataset.i;
    if (dests.includes(i)) {
      const from = sel;
      sel = null;
      if (ms.some(m => m.from === from && m.to === i && m.promo)) { promoFor = { from, to: i }; render(s, el, opts); }
      else play({ from, to: i });
    } else { sel = i; promoFor = null; render(s, el, opts); }
  }));
  el.querySelectorAll('[data-promo]').forEach(b => (b.onclick = () => { const m = promoFor; promoFor = null; play({ ...m, promo: b.dataset.promo }); }));
}
