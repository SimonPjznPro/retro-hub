// Bataille navale : chacun place sa flotte en secret (placement au hasard, à remélanger à volonté),
// puis on tire chacun son tour sur la grille adverse. Le premier à couler toute la flotte adverse gagne.
export const meta = {
  id: 'navale',
  name: { fr: 'Bataille navale', en: 'Sea Battle' },
  bgg: 2425, // jeu traditionnel
  minPlayers: 2,
  maxPlayers: 2,
  summary: { fr: 'Placez votre flotte en secret, puis tirez à tour de rôle pour couler celle de l\'adversaire.' },
  rules: {
    fr: `<p><b>Flotte :</b> un porte-avions (5 cases), un cuirassé (4), un croiseur (3), un sous-marin (3) et un torpilleur (2), sur une grille de 10 × 10. Les bateaux ne se touchent pas.</p>
      <p><b>Placement :</b> ta flotte est placée au hasard ; appuie sur « Mélanger » tant qu'elle ne te plaît pas, puis sur « Prêt ».</p>
      <p><b>Combat :</b> à ton tour, tire sur une case de la grille adverse : <b>à l'eau</b>, <b>touché</b> ou <b>coulé</b> quand toutes les cases d'un bateau sont touchées. Puis c'est à l'adversaire.</p>
      <p>Le premier qui coule toute la flotte adverse gagne.</p>`,
  },
  icon: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#1565c0"/>
    <path d="M0 25h100M0 50h100M0 75h100M25 0v100M50 0v100M75 0v100" stroke="#fff3"/>
    <path d="M18 58h58l-8 12H26z" fill="#455a64"/><rect x="34" y="46" width="18" height="12" fill="#607d8b"/>
    <circle cx="70" cy="30" r="9" fill="#e53935"/><path d="M64 24l12 12M76 24L64 36" stroke="#fff" stroke-width="3"/></svg>`,
};

const N = 10, SHIPS = [['Porte-avions', 5], ['Cuirassé', 4], ['Croiseur', 3], ['Sous-marin', 3], ['Torpilleur', 2]];

// Flotte au hasard : [[cases...], ...] dans l'ordre de SHIPS, sans bateaux qui se touchent.
export function randomFleet(rand = Math.random) {
  for (;;) {
    const taken = new Set(), fleet = [];
    for (const [, len] of SHIPS) {
      let ok = false;
      for (let tries = 0; tries < 200 && !ok; tries++) {
        const h = rand() < 0.5, r = Math.floor(rand() * (h ? N : N - len + 1)), c = Math.floor(rand() * (h ? N - len + 1 : N));
        const cells = Array.from({ length: len }, (_, i) => (h ? r * N + c + i : (r + i) * N + c));
        const near = (k) => [-1, 0, 1].some((dr) => [-1, 0, 1].some((dc) => {
          const rr = Math.floor(k / N) + dr, cc = (k % N) + dc;
          return rr >= 0 && rr < N && cc >= 0 && cc < N && taken.has(rr * N + cc);
        }));
        if (cells.some(near)) continue;
        cells.forEach((k) => taken.add(k));
        fleet.push(cells);
        ok = true;
      }
      if (!ok) break;
    }
    if (fleet.length === SHIPS.length) return fleet;
  }
}

export function setup() {
  return { phase: 'place', fleets: [randomFleet(), randomFleet()], ready: [false, false], shots: [[], []], hitLog: [[], []], turn: 0, winner: null, last: null };
}

const sunk = (fleet, shots, i) => fleet[i].every((k) => shots.includes(k));
export const waitingFor = (s) => (s.phase === 'place' ? [0, 1].filter((p) => !s.ready[p]) : [s.turn]);

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (s.phase === 'place') {
    if (s.ready[p]) throw new Error('badMove');
    if (mv?.shuffle) s.fleets[p] = randomFleet();
    else if (mv?.ready) s.ready[p] = true;
    else throw new Error('badMove');
    if (s.ready.every(Boolean)) s.phase = 'fire';
    return s;
  }
  if (p !== s.turn) throw new Error('notYourTurn');
  const k = mv?.fire, foe = 1 - p;
  if (!Number.isInteger(k) || k < 0 || k >= N * N || s.shots[p].includes(k)) throw new Error('invalidCell');
  s.shots[p].push(k);
  const ship = s.fleets[foe].findIndex((cells) => cells.includes(k));
  if (ship >= 0) s.hitLog[p].push(k); // public : chacun voit où il a touché
  s.last = { p, k, hit: ship >= 0, sunk: ship >= 0 && sunk(s.fleets[foe], s.shots[p], ship) ? ship : null };
  if (s.fleets[foe].every((_, i) => sunk(s.fleets[foe], s.shots[p], i))) s.winner = p;
  else s.turn = foe;
  return s;
}

// Ce que voit le joueur p : sa flotte, et de la flotte adverse seulement les bateaux coulés (null sinon).
export function view(s, p) {
  if (s.winner != null) return s;
  return { ...s, fleets: s.fleets.map((f, q) => (q === p ? f : f.map((cells, i) => (sunk(f, s.shots[1 - q], i) ? cells : null)))) };
}

// Fantôme : achève un bateau touché (cases voisines, dans l'alignement), sinon tire en damier au hasard.
export function bot(s, p) {
  if (s.phase === 'place') return { ready: true };
  const shots = s.shots[p], sunkCells = new Set(s.fleets[1 - p].filter(Boolean).flat());
  const hits = s.hitLog[p].filter((k) => !sunkCells.has(k));
  const free = (k) => k >= 0 && k < N * N && !shots.includes(k);
  const row = (k) => Math.floor(k / N);
  for (const k of hits) {
    const horiz = hits.some((q) => q !== k && row(q) === row(k)), vert = hits.some((q) => q !== k && q % N === k % N);
    const cand = [
      ...(horiz ? [] : [k - N, k + N]),
      ...(vert ? [] : [k % N ? k - 1 : -1, k % N < N - 1 ? k + 1 : -1]),
    ].filter(free);
    if (cand.length) return { fire: cand[Math.floor(Math.random() * cand.length)] };
  }
  const opts = [...Array(N * N).keys()].filter((k) => free(k) && (row(k) + k) % 2 === 0);
  const all = opts.length ? opts : [...Array(N * N).keys()].filter(free);
  return { fire: all[Math.floor(Math.random() * all.length)] };
}

export function status(s, { me, players }) {
  const name = (i) => String(players[i]?.name ?? '?').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  if (s.phase === 'place') return s.ready[me] ? `En attente de ${name(1 - me)}…` : '<b>Place ta flotte puis appuie sur « Prêt »</b>';
  return s.turn === me ? '<b>À toi de tirer</b>' : `${name(s.turn)} tire…`;
}
export const seat = (s, i) => (s.phase === 'place' ? (s.ready[i] ? '✅ prêt' : '⚓ place sa flotte') : `🎯 ${s.shots[i].length} tirs`);
export const center = (s) => (!s.last ? '⚓' : s.last.sunk != null ? '💥 Coulé !' : s.last.hit ? '🔥 Touché' : '💧 À l\'eau');

const coord = (k) => `${'ABCDEFGHIJ'[Math.floor(k / N)]}${(k % N) + 1}`;
export const strings = { fr: {
  h_ready: '{name} est prêt', h_miss: '{name} tire en {c} : à l\'eau', h_hit: '{name} tire en {c} : touché !', h_sunk: '{name} tire en {c} : {ship} coulé !',
} };
export function describe(b, p, mv, s) {
  if (mv?.shuffle) return null;
  if (mv?.ready) return { k: 'h_ready' };
  const L = s.last;
  return { k: L.sunk != null ? 'h_sunk' : L.hit ? 'h_hit' : 'h_miss', a: { c: coord(L.k), ship: L.sunk != null ? SHIPS[L.sunk][0] : '' } };
}

// Deux grilles : la tienne (tes bateaux, les tirs reçus) et celle de l'adversaire (où tu tires).
export function render(s, el, { me, play }) {
  const p = me === 1 ? 1 : 0, foe = 1 - p, mine = s.fleets[p];
  const myShip = new Set(mine.flat()), foeSunk = new Set(s.fleets[foe].filter(Boolean).flat());
  const hitsOnFoe = new Set(s.hitLog[p]);
  const grid = (cls, cell) => `<div class="nv-grid ${cls}">${Array.from({ length: N * N }, (_, k) => cell(k)).join('')}</div>`;
  const shotsOnMe = new Set(s.shots[foe]);
  const own = grid('own', (k) => `<span class="${myShip.has(k) ? 'ship' : ''} ${shotsOnMe.has(k) ? (myShip.has(k) ? 'hit' : 'miss') : ''}"></span>`);
  const canFire = s.phase === 'fire' && s.turn === me && s.winner == null;
  const target = grid('foe', (k) => {
    const shot = s.shots[p].includes(k), hit = foeSunk.has(k) || hitsOnFoe.has(k);
    return `<button data-k="${k}" class="${shot ? (hit ? 'hit' : 'miss') : ''} ${foeSunk.has(k) ? 'sunk' : ''} ${s.last?.p === p && s.last.k === k ? 'new' : ''}" ${canFire && !shot ? '' : 'disabled'} aria-label="${coord(k)}"></button>`;
  });
  el.innerHTML = `<style>
    .nv-grid { display:grid; grid-template-columns:repeat(${N},1fr); gap:2px; background:#0d47a1; padding:2px; width:min(100%,340px); margin:6px auto; }
    .nv-grid > span, .nv-grid > button { aspect-ratio:1; background:#1e88e5; border:0; padding:0; border-radius:0; min-width:0; opacity:1; }
    .party .nv-grid > button:disabled { opacity:1; cursor:default; }
    .nv-grid .ship { background:#90a4ae; } .nv-grid .sunk { background:#37474f !important; }
    .nv-grid .miss { background:#bbdefb; } .nv-grid .hit { background:#e53935; }
    .nv-grid.foe button:not(:disabled) { cursor:crosshair; } .nv-grid.foe button:not(:disabled):hover { background:#64b5f6; }
    .nv-grid .new { outline:3px solid #ffd23f; outline-offset:-3px; }
    .nv-grid.own { width:min(70%,240px); } .nv-title { text-align:center; font-weight:700; margin-top:8px; }
  </style>
  ${s.phase === 'place' ? `<p class="nv-title">Ta flotte</p>${own}
    ${s.ready[p] ? '' : '<div class="row" style="justify-content:center"><button class="nv-shuffle">🔀 Mélanger</button><button class="primary nv-ready">Prêt</button></div>'}`
    : `<p class="nv-title">Flotte adverse</p>${target}<p class="nv-title">Ta flotte</p>${own}`}`;
  el.querySelector('.nv-shuffle')?.addEventListener('click', () => play({ shuffle: true }));
  el.querySelector('.nv-ready')?.addEventListener('click', () => play({ ready: true }));
  el.querySelectorAll('.nv-grid.foe button:not(:disabled)').forEach((b) => b.addEventListener('click', () => play({ fire: +b.dataset.k })));
}
