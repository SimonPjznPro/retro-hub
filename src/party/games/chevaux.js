// Petits chevaux : faire le tour du plateau avec ses chevaux et les ramener à l'écurie centrale.
// Position d'un cheval (relative à son joueur) : -1 = à l'écurie, 0..55 = sur le tour (case de
// départ = 0), 56..61 = l'escalier final, 61 = arrivé. Case absolue sur le tour : (14 * joueur + pos) % 56.
export const meta = {
  id: 'chevaux',
  name: { fr: 'Petits chevaux', en: 'Horse Race' },
  bgg: 2136, // jeu traditionnel (famille des « Pachisi »)
  minPlayers: 2,
  maxPlayers: 4,
  summary: { fr: 'Sortez vos chevaux sur un 6, faites le tour du plateau et renvoyez ceux des autres à l\'écurie.' },
  options: [{ id: 'horses', label: { fr: 'Chevaux par joueur' }, choices: [
    { id: '4', label: { fr: '4 (partie complète)' } }, { id: '2', label: { fr: '2 (partie rapide)' } }] }],
  rules: {
    fr: `<p><b>But :</b> être le premier à amener tous ses chevaux au centre.</p>
      <p><b>À ton tour</b>, lance le dé, puis choisis le cheval à avancer d'autant de cases.</p>
      <p><b>Sortir de l'écurie</b> : il faut un <b>6</b>. Le cheval se place sur ta case de départ.</p>
      <p><b>Un 6 fait rejouer.</b> Si aucun cheval ne peut bouger, tu passes ton tour.</p>
      <p><b>Manger</b> : s'arrêter sur la case d'un cheval adverse le renvoie à son écurie. On ne peut pas s'arrêter sur un de ses propres chevaux.</p>
      <p><b>L'escalier</b> : après un tour complet, le cheval monte les 6 marches de sa couleur jusqu'au centre. Il faut le nombre exact pour arriver (on ne dépasse pas).</p>`,
  },
  icon: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#f4ecd8"/>
    <circle cx="50" cy="50" r="38" fill="none" stroke="#c8b58a" stroke-width="10"/>
    <path d="M50 12v76M12 50h76" stroke="#c8b58a" stroke-width="8"/>
    <circle cx="50" cy="50" r="9" fill="#5d4037"/>
    <circle cx="50" cy="12" r="7" fill="#e53935"/><circle cx="88" cy="50" r="7" fill="#1e88e5"/>
    <circle cx="50" cy="88" r="7" fill="#43a047"/><circle cx="12" cy="50" r="7" fill="#fdd835"/></svg>`,
};

const TRACK = 56, SIDE = 14, HOME = 61;
const rollDie = () => 1 + Math.floor(Math.random() * 6);
const abs = (p, pos) => (SIDE * p + pos) % TRACK;

export function setup(n, options = {}) {
  const count = options.horses === '2' ? 2 : 4;
  return { n, horses: Array.from({ length: n }, () => Array(count).fill(-1)), turn: 0, die: null, winner: null, last: null };
}

// Position d'arrivée du cheval k du joueur p avec le dé d, ou null si le coup est interdit.
function target(s, p, k, d) {
  const pos = s.horses[p][k];
  if (pos === HOME) return null;
  const to = pos < 0 ? (d === 6 ? 0 : null) : pos + d;
  if (to == null || to > HOME) return null;
  // Pas deux chevaux du même joueur sur la même case (sauf au centre)
  if (to !== HOME && s.horses[p].some((q, j) => j !== k && q === to)) return null;
  return to;
}
export const movable = (s, p) => (s.die == null ? [] : s.horses[p].map((_, k) => k).filter((k) => target(s, p, k, s.die) != null));

const next = (s) => {
  const again = s.die === 6;
  s.die = null;
  if (!again) s.turn = (s.turn + 1) % s.n;
};

export function move(state, player, mv) {
  if (player !== state.turn) throw new Error('notYourTurn');
  const s = structuredClone(state);
  if (mv?.roll) {
    if (s.die != null) throw new Error('badMove');
    s.die = rollDie();
    s.last = { p: player, die: s.die };
    if (!movable(s, player).length) (s.last.pass = true), next(s); // rien à bouger : on passe (un 6 fait quand même rejouer)
    return s;
  }
  const k = mv?.horse;
  if (s.die == null || !Number.isInteger(k) || k < 0 || k >= s.horses[player].length) throw new Error('badMove');
  const to = target(s, player, k, s.die);
  if (to == null) throw new Error('badMove');
  s.last = { p: player, die: s.die, k, from: s.horses[player][k], to };
  s.horses[player][k] = to;
  // Manger : un cheval adverse sur la même case du tour retourne à l'écurie
  if (to < TRACK) {
    s.horses.forEach((hs, q) => hs.forEach((pos, j) => {
      if (q !== player && pos >= 0 && pos < TRACK && abs(q, pos) === abs(player, to)) (hs[j] = -1), (s.last.ate = q);
    }));
  }
  if (s.horses[player].every((pos) => pos === HOME)) s.winner = player;
  else next(s);
  return s;
}

// Fantôme : manger > sortir un cheval > arriver > avancer le plus avancé.
export function bot(s, p) {
  if (s.die == null) return { roll: true };
  const opts = movable(s, p).map((k) => {
    const to = target(s, p, k, s.die), from = s.horses[p][k];
    const eats = to < TRACK && s.horses.some((hs, q) => q !== p && hs.some((pos) => pos >= 0 && pos < TRACK && abs(q, pos) === abs(p, to)));
    return { k, score: (eats ? 1000 : 0) + (from < 0 ? 500 : 0) + (to === HOME ? 300 : 0) + from };
  });
  return { horse: opts.sort((a, b) => b.score - a.score)[0].k };
}

const DICE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
export function status(s, { me, players }) {
  const name = String(players[s.turn]?.name ?? '?').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  if (s.turn !== me) return `Tour de ${name}${s.die ? ` — dé : ${s.die}` : ''}`;
  return s.die == null ? '<b>À toi : lance le dé</b>' : `<b>Dé : ${s.die} — choisis un cheval</b>`;
}
export const seat = (s, i) => `🏁 ${s.horses[i].filter((p) => p === HOME).length}/${s.horses[i].length}`;
export const center = (s) => (s.last ? `<span style="font-size:2rem">${DICE[s.last.die - 1]}</span>` : '🎲');

export const strings = { fr: {
  h_roll: '{name} fait {d}', h_pass: '{name} fait {d} : aucun cheval ne peut bouger', h_out: '{name} sort un cheval',
  h_go: '{name} avance de {d}', h_home: '{name} amène un cheval au centre 🏁', h_eat: '{name} renvoie un cheval de {other} à l\'écurie !',
} };
export function describe(b, p, mv, s) {
  const L = s.last;
  if (mv?.roll) return L.pass ? { k: 'h_pass', a: { d: L.die } } : null; // le jet seul n'est pas noté : le coup suivant le dit
  return [{ k: L.from < 0 ? 'h_out' : L.to === HOME ? 'h_home' : 'h_go', a: { d: L.die } }, L.ate != null && { k: 'h_eat', a: { o: L.ate } }];
}

// Plateau : le tour en anneau (56 cases), l'escalier de chaque joueur vers le centre, les écuries dehors.
const C = 200, R = 160;
const ringXY = (a) => {
  const t = (a / TRACK) * Math.PI * 2 - Math.PI / 2;
  return [C + R * Math.cos(t), C + R * Math.sin(t)];
};
// Case d'un cheval à l'écran (escalier : du tour vers le centre, dans l'axe du départ du joueur)
function cellXY(p, pos, k) {
  if (pos < 0) {
    // Écurie : 4 places en carré juste à l'extérieur de la case de départ
    const [x, y] = ringXY(abs(p, 0)), dx = (x - C) / R, dy = (y - C) / R;
    const u = (k % 2 ? 1 : -1) * 8, v = R + 22 + (k > 1 ? 8 : -8);
    return [C + dx * v - dy * u, C + dy * v + dx * u];
  }
  if (pos < TRACK) return ringXY(abs(p, pos));
  const [x, y] = ringXY(abs(p, TRACK - 1) + 0.5), f = (pos - TRACK + 1) / 7;
  return [x + (C - x) * f, y + (C - y) * f];
}

export function render(s, el, { me, play, colors }) {
  const mine = s.turn === me && s.winner == null, can = mine ? movable(s, me) : [];
  const cells = Array.from({ length: TRACK }, (_, a) => {
    const [x, y] = ringXY(a), start = a % SIDE === 0 && a / SIDE < s.n;
    return `<circle cx="${x}" cy="${y}" r="9" fill="${start ? colors[a / SIDE] ?? '#ccc' : '#f4ecd8'}" stroke="#8d7b5a" stroke-width="1.5" opacity="${start ? 0.6 : 1}"/>`;
  }).join('');
  const stairs = Array.from({ length: s.n }, (_, p) => Array.from({ length: 5 }, (_, j) => {
    const [x, y] = cellXY(p, TRACK + j, 0);
    return `<circle cx="${x}" cy="${y}" r="8" fill="${colors[p] ?? '#ccc'}" opacity=".35"/>`;
  }).join('')).join('');
  const horses = s.horses.flatMap((hs, p) => hs.map((pos, k) => {
    const [x, y] = pos === HOME ? [C + (k - 1.5) * 10 + (p % 2) * 4, C + (p - 1.5) * 6] : cellXY(p, pos, k);
    const on = p === me && can.includes(k);
    return `<g class="ch-horse ${on ? 'can' : ''}" data-k="${on ? k : ''}" transform="translate(${x} ${y})">
      ${on ? '<circle r="13" fill="none" stroke="#fff" stroke-width="3"><animate attributeName="r" values="11;14;11" dur="1s" repeatCount="indefinite"/></circle>' : ''}
      <circle r="8" fill="${colors[p] ?? '#888'}" stroke="#000" stroke-width="1.5"/><text y="4" font-size="10" text-anchor="middle">♞</text></g>`;
  })).join('');
  el.innerHTML = `<style>.ch-horse.can { cursor: pointer; } .chx-board { display:block; width:100%; max-width:420px; margin:0 auto; }</style>
    <svg class="chx-board" viewBox="0 0 400 400"><rect width="400" height="400" fill="#3e5f3a"/>
      <circle cx="${C}" cy="${C}" r="${R}" fill="none" stroke="#c8b58a" stroke-width="22"/>
      ${cells}${stairs}<circle cx="${C}" cy="${C}" r="16" fill="#5d4037"/>${horses}</svg>
    <div class="row" style="justify-content:center">
      ${mine && s.die == null ? '<button class="primary chx-roll">🎲 Lancer le dé</button>' : ''}
      ${s.die != null ? `<span style="font-size:2.4rem">${DICE[s.die - 1]}</span>` : ''}</div>`;
  el.querySelector('.chx-roll')?.addEventListener('click', () => play({ roll: true }));
  el.querySelectorAll('.ch-horse.can').forEach((g) => g.addEventListener('click', () => play({ horse: +g.dataset.k })));
}
