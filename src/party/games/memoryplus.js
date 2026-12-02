// Memory+ : retrouvez 3 cartes de la même heure, sur la table ou aux extrémités des mains des joueurs.
export const meta = {
  id: 'memoryplus',
  name: { fr: 'Memory+', en: 'Memory+' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: {
    fr: 'Mémoire et déduction : réunissez des trios d\'heures. 3 trios ou le trio de 7h pour gagner.',
    en: 'Memory and deduction: collect trios of hours. 3 trios or the 7 o\'clock trio wins.',
  },
  rules: {
    fr: `<p><b>Les cartes :</b> 36 cartes, 3 exemplaires de chaque heure de 1h à 12h. Chaque joueur reçoit une main, triée de la plus basse à la plus haute ; le reste est posé face cachée sur la table.</p>
      <p><b>À votre tour :</b> retournez une carte à la fois, au choix : une carte de la table, ou la carte <i>la plus basse</i> ou <i>la plus haute</i> de la main d'un joueur (vous compris).</p>
      <p>Si les deux premières cartes sont identiques, retournez-en une troisième. Dès qu'une carte est différente, c'est raté : tout est recaché et le tour passe. Retenez bien ce qui a été montré !</p>
      <p><b>Trio :</b> 3 cartes identiques retournées = vous les gagnez et marquez 1 point. Le tour passe ensuite.</p>
      <p><b>Victoire :</b> le premier joueur à 3 trios, ou celui qui réunit le trio de 7h, gagne immédiatement.</p>`,
    en: `<p><b>The cards:</b> 36 cards, 3 copies of each hour from 1 to 12 o'clock. Each player gets a hand, sorted from lowest to highest; the rest is laid face down on the table.</p>
      <p><b>On your turn:</b> reveal one card at a time: a table card, or the <i>lowest</i> or <i>highest</i> card in a player's hand (yours included).</p>
      <p>If the first two cards match, reveal a third one. As soon as a card differs, you miss: everything is hidden again and the turn passes. Remember what was shown!</p>
      <p><b>Trio:</b> 3 matching cards revealed = you win them and score 1 point. Then the turn passes.</p>
      <p><b>Victory:</b> the first player with 3 trios, or whoever collects the 7 o'clock trio, wins at once.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><g stroke="#0004" stroke-width="2">
    <rect x="8" y="12" width="32" height="56" rx="6" fill="#455a64"/><rect x="44" y="12" width="32" height="56" rx="6" fill="#fb8c00"/>
    <rect x="80" y="12" width="32" height="56" rx="6" fill="#fb8c00"/></g>
    <g fill="#fff"><circle cx="60" cy="36" r="12"/><circle cx="96" cy="36" r="12"/></g>
    <g stroke="#222" stroke-width="2.5" stroke-linecap="round"><path d="M60 36v-9M60 36l-6 6M96 36v-9M96 36l-6 6"/></g>
    <text x="24" y="46" font-size="20" text-anchor="middle" fill="#fff">?</text></svg>`,
};

export const strings = {
  fr: {
    table: 'Table', low: '⬅ Plus basse', high: 'Plus haute ➡', revealed: 'Cartes retournées', pick: 'Retournez une carte ({n}/{max})',
    miss: '{name} a raté : {cards}', trio: '{name} gagne le trio de {h}h !', trios: 'Trios', badCard: 'Carte indisponible', you: 'vous',
  },
  en: {
    table: 'Table', low: '⬅ Lowest', high: 'Highest ➡', revealed: 'Revealed cards', pick: 'Reveal a card ({n}/{max})',
    miss: '{name} missed: {cards}', trio: '{name} wins the {h} o\'clock trio!', trios: 'Trios', badCard: 'Card not available', you: 'you',
  },
};

const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export function setup(n) {
  const cards = shuffle(Array.from({ length: 36 }, (_, i) => (i % 12) + 1));
  const size = Math.floor(27 / n); // 2 j. : 13 cartes, 3 j. : 9, 4 j. : 6, 5 j. : 5, 6 j. : 4
  return {
    hands: Array.from({ length: n }, (_, p) => cards.slice(p * size, (p + 1) * size).sort((a, b) => a - b)),
    table: cards.slice(n * size), up: [], trios: Array.from({ length: n }, () => []), turn: 0, recent: [], seq: 0, winner: null,
  };
}

// Indices encore cachés aux deux bouts de la main du joueur j (la main est triée).
export function ends(s, j) {
  const shown = s.up.filter(u => u.from === j).map(u => u.i);
  const free = s.hands[j].map((_, i) => i).filter(i => !shown.includes(i));
  return free.length ? { low: free[0], high: free.at(-1) } : null;
}

export function move(state, p, mv) {
  if (p !== state.turn) throw new Error('notYourTurn');
  const s = structuredClone(state);
  let from, i;
  if (Number.isInteger(mv?.table)) {
    from = 't'; i = mv.table;
    if (s.table[i] == null || s.up.some(u => u.from === 't' && u.i === i)) throw new Error('badCard');
  } else if (Number.isInteger(mv?.player) && s.hands[mv.player] && ['low', 'high'].includes(mv.end)) {
    from = mv.player; i = ends(s, from)?.[mv.end];
    if (i == null) throw new Error('badCard');
  } else throw new Error('badMove');
  s.up.push({ from, i, v: from === 't' ? s.table[i] : s.hands[from][i] });

  const same = s.up.every(u => u.v === s.up[0].v);
  if (same && s.up.length < 3) return s;
  s.recent = [...s.recent, { p, up: s.up, ok: same, id: ++s.seq }].slice(-s.hands.length); // un tour de table, visible de tous
  if (same) {
    for (const u of s.up) if (u.from === 't') s.table[u.i] = null;
    for (const u of [...s.up].sort((a, b) => b.i - a.i)) if (u.from !== 't') s.hands[u.from].splice(u.i, 1);
    s.trios[p].push(s.up[0].v);
    if (s.trios[p].length >= 3 || s.up[0].v === 7) s.winner = p;
  }
  s.up = [];
  s.turn = (p + 1) % s.hands.length;
  return s;
}

// Chacun voit sa main ; le reste n'est visible que retourné (s.up) ou montré pendant le dernier tour de table (s.recent).
export function view(s, me) {
  return { ...s, table: s.table.map(v => (v == null ? null : 0)), hands: s.hands.map((h, j) => (j === me ? h : h.map(() => 0))) };
}

export function bot(s, p) {
  const moves = [
    ...s.table.flatMap((v, i) => (v != null && !s.up.some(u => u.from === 't' && u.i === i) ? [{ table: i }] : [])),
    ...s.hands.flatMap((_, j) => (ends(s, j) ? [{ player: j, end: 'low' }, { player: j, end: 'high' }] : [])),
  ];
  // Le fantôme retient les cartes de la table montrées pendant le dernier tour de table (comme l'affichage).
  const known = new Map();
  for (const r of s.recent) for (const u of r.up)
    if (u.from === 't' && s.table[u.i] != null && !s.up.some(x => x.from === 't' && x.i === u.i)) known.set(u.i, u.v);
  const count = v => [...known.values()].filter(x => x === v).length;
  const mine = ends(s, p), h = s.hands[p], want = s.up[0]?.v;
  if (want != null) {
    const e = mine && ['low', 'high'].find(e => h[mine[e]] === want);
    if (e) return { player: p, end: e };
    const i = [...known].find(([, v]) => v === want)?.[0];
    if (i != null) return { table: i };
  } else if (mine && Math.random() < 0.7) { // parfois la table, sinon un trio caché sur la table resterait introuvable
    const n = v => h.filter(x => x === v).length + count(v); // commence par l'heure la plus fournie
    return { player: p, end: n(h[mine.low]) >= n(h[mine.high]) ? 'low' : 'high' };
  } else {
    const i = [...known].find(([, v]) => count(v) >= 2)?.[0];
    if (i != null) return { table: i };
  }
  return moves[Math.floor(Math.random() * moves.length)];
}

function clock(h, size = 48, cls = '', label = '?') {
  const a = (h * Math.PI) / 6;
  const hh = h ? `<line x1="50" y1="52" x2="${50 + 20 * Math.sin(a)}" y2="${52 - 20 * Math.cos(a)}" stroke="#222" stroke-width="6" stroke-linecap="round"/>
    <line x1="50" y1="52" x2="50" y2="24" stroke="#222" stroke-width="3.5" stroke-linecap="round"/><circle cx="50" cy="52" r="4" fill="#222"/>` : '';
  const face = h
    ? `<rect x="3" y="3" width="94" height="124" rx="10" fill="hsl(${h * 30} 60% ${h === 7 ? 40 : 46}%)" ${h === 7 ? 'stroke="#ffd600" stroke-width="5"' : ''}/>
      <circle cx="50" cy="52" r="36" fill="#fff"/>${hh}<text x="50" y="118" font-size="24" font-weight="800" text-anchor="middle" fill="#fff">${h}h</text>`
    : `<rect x="3" y="3" width="94" height="124" rx="10" fill="#455a64" stroke="#0003" stroke-width="3"/>
      <circle cx="50" cy="65" r="30" fill="none" stroke="#fff6" stroke-width="5"/><text x="50" y="76" font-size="32" text-anchor="middle" fill="#fff9">${label}</text>`;
  return `<svg class="mp-c ${cls}" viewBox="0 0 100 130" width="${size}" height="${size * 1.3}">${face}</svg>`;
}

const CSS = `
  .mp { display:grid; grid-template-columns:1fr 210px; gap:16px; align-items:start; }
  @media (max-width:700px) { .mp { grid-template-columns:1fr; } }
  .mp-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .mp-box h3 { margin:0 0 8px; }
  .mp-grid { display:flex; flex-wrap:wrap; gap:8px; }
  .mp button.c { padding:0; border:none; background:none; border-radius:10px; }
  .mp button.c:not(:disabled):hover .mp-c { transform:translateY(-4px); }
  .mp button.c:disabled { opacity:1; cursor:default; }
  .mp-c { transition:transform .15s; display:block; }
  .mp-c.new { animation:mp-flip .45s ease-out; }
  @keyframes mp-flip { 0% { transform:rotateY(90deg) } 100% { transform:none } }
  .mp-gone { width:48px; height:62px; border:2px dashed #8884; border-radius:10px; }
  .mp-pl { border-left:6px solid; padding:8px; border-radius:10px; margin-bottom:8px; }
  .mp-pl.turn { background:#8882; outline:2px solid var(--accent); }
  .mp-pl .hand { display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin-top:6px; }
  .mp-pl .end { font-size:.85rem; padding:6px 10px; }
  .mp-up { display:flex; gap:10px; min-height:94px; align-items:center; }
  .mp-last { margin-bottom:6px; padding:8px 12px; border-radius:10px; background:#8882; }
  .mp-last.ok { background:#43a04733; font-weight:700; }
  .mp-side .pl { display:flex; align-items:center; gap:6px; padding:4px; flex-wrap:wrap; }
  .mp-side .pl b { margin-left:auto; }
`;

let seenUp = new Set(), flashed = null, current = null; // animation des nouvelles cartes ; dernier coup montré brièvement

export function render(s, el, opts) {
  const { me, play, t, players, colors } = opts;
  current = s;
  // Le coup qui vient de finir reste visible 2,5 s (le temps de le mémoriser), puis tout est recaché.
  const L = s.recent.at(-1), flash = L && L.id !== flashed && !s.up.length ? L : null;
  flashed = L?.id;
  if (flash) setTimeout(() => current === s && el.isConnected && render(s, el, opts), 2500);
  const shown = flash && !flash.ok ? flash.up : s.up;
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const mine = s.turn === me && s.winner == null;
  const key = u => `${s.seq}:${u.from}:${u.i}`;
  const upAt = (from, i) => shown.find(u => u.from === from && u.i === i);
  const face = (u, size) => clock(u.v, size, seenUp.has(key(u)) ? '' : 'new');

  const table = s.table.map((v, i) => {
    if (v == null) return '<span class="mp-gone"></span>';
    const u = upAt('t', i);
    return `<button class="c" data-t="${i}" ${mine && !u ? '' : 'disabled'} aria-label="${t('table')} ${i + 1}">${u ? face(u) : clock(0, 48, '', i + 1)}</button>`;
  }).join('');

  const hands = s.hands.map((h, j) => {
    const e = ends(s, j), can = mine && e;
    const cards = h.map((v, i) => { const u = upAt(j, i); return u ? face(u, 40) : clock(j === me ? v : 0, 40); }).join('');
    return `<div class="mp-pl ${j === s.turn ? 'turn' : ''}" style="border-color:${colors[j]}">${name(j)}${j === me ? ` (${t('you')})` : ''}
      <div class="hand">${can ? `<button class="end" data-p="${j}" data-end="low">${t('low')}</button>` : ''}${cards}${can ? `<button class="end" data-p="${j}" data-end="high">${t('high')}</button>` : ''}</div></div>`;
  }).join('');

  const last = flash ? `<div class="mp-last ${flash.ok ? 'ok' : ''}">${flash.ok ? t('trio', { name: name(flash.p), h: flash.up[0].v })
    : t('miss', { name: name(flash.p), cards: flash.up.map(u => u.v + 'h').join(', ') })}</div>` : '';

  el.innerHTML = `<style>${CSS}</style><div class="mp"><div>
      <div class="mp-box"><h3>${t('revealed')}</h3>
        <div class="mp-up">${(flash ? flash.up : s.up).map(u => face(u, 64)).join('') || (mine ? '' : '…')}</div>
        ${last}${mine && !flash ? `<p style="margin:6px 0 0"><b>${t('pick', { n: s.up.length + 1, max: s.up.length >= 2 ? 3 : 2 })}</b></p>` : ''}</div>
      <div class="mp-box"><h3>${t('table')}</h3><div class="mp-grid">${table}</div></div>
      <div class="mp-box">${hands}</div></div>
    <div class="mp-side mp-box"><h3>${t('trios')}</h3>${s.trios.map((tr, i) => `<div class="pl">${name(i)}<b>${tr.length}</b>
      <span style="width:100%">${tr.map(h => clock(h, 22)).join(' ')}</span></div>`).join('')}</div></div>`;

  el.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => play({ table: +b.dataset.t })));
  el.querySelectorAll('[data-end]').forEach(b => (b.onclick = () => play({ player: +b.dataset.p, end: b.dataset.end })));
  seenUp = new Set(shown.map(key));
}

export const seat = (s, i) => `🕒 ${s.hands[i].length} · ${'⭐'.repeat(s.trios[i].length) || '0 trio'}`;

Object.assign(strings.fr, { h_rt: '{name} retourne la carte n°{n} de la table : {h}h', h_rp: '{name} retourne une carte de {other} : {h}h', h_miss: '{name} rate son tour', h_trio: '{name} gagne le trio de {h}h !' });
Object.assign(strings.en, { h_rt: '{name} flips table card #{n}: {h}h', h_rp: "{name} flips one of {other}'s cards: {h}h", h_miss: '{name} misses', h_trio: '{name} wins the {h}h trio!' });
export function describe(b, p, mv, a) {
  const done = a.recent.at(-1)?.id !== b.recent.at(-1)?.id;
  const v = (done ? a.recent.at(-1).up : a.up).at(-1).v; // carte retournée publiquement
  const out = [Number.isInteger(mv.table) ? { k: 'h_rt', a: { n: mv.table + 1, h: v } } : { k: 'h_rp', a: { o: mv.player, h: v } }];
  if (done) out.push(a.recent.at(-1).ok ? { k: 'h_trio', a: { h: v } } : { k: 'h_miss' });
  return out;
}
export const center = s => s.up.map(u => clock(u.v, 26)).join('') || '🕒';
