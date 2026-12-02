import { countdown, expired } from './lib/timer.js';

// Jeu de dessin : à tour de rôle, un joueur dessine un mot (choisi parmi 3) sur son écran, les autres
// voient le dessin trait par trait et tapent leurs propositions. Trouver vite rapporte plus ; le
// dessinateur marque pour chaque joueur qui trouve. Pas de fantômes (ils ne savent pas dessiner).
export const meta = {
  id: 'dessin',
  name: { fr: 'Dessine-moi ça', en: 'Draw It' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: { fr: 'Un joueur dessine un mot, les autres devinent en direct. Le plus rapide marque le plus.' },
  options: [{ id: 'rounds', label: { fr: 'Tours' }, choices: ['2', '1', '3'].map((id) => ({ id, label: { fr: `${id} tour${id > 1 ? 's' : ''} (chacun dessine ${id} fois)` } })) }],
  rules: {
    fr: `<p><b>Le dessinateur</b> choisit un mot parmi 3, puis le dessine en <b>80 secondes</b>. Interdit d'écrire des lettres ou des chiffres !</p>
      <p><b>Les autres</b> voient le dessin apparaître trait par trait et tapent leurs propositions. Les accents et les majuscules ne comptent pas.</p>
      <p><b>Points :</b> le premier qui trouve marque 100, le suivant 85, puis 70… (50 minimum). Le dessinateur marque 30 points par joueur qui trouve.</p>
      <p>Le tour s'arrête quand tout le monde a trouvé ou que le temps est écoulé. Chacun dessine à son tour ; le plus haut score à la fin gagne.</p>`,
  },
  icon: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#fafafa"/>
    <path d="M20 70c10-30 25-40 35-25s20 10 25-10" fill="none" stroke="#1e88e5" stroke-width="6" stroke-linecap="round"/>
    <circle cx="30" cy="30" r="10" fill="none" stroke="#e53935" stroke-width="5"/>
    <path d="M62 82l22-22 6 6-22 22z" fill="#fdd835" stroke="#5d4037" stroke-width="2"/><path d="M62 82l-4 10 10-4z" fill="#5d4037"/></svg>`,
};

const WORDS = `chat chien cheval vache cochon mouton lapin souris éléphant girafe lion tigre serpent poisson requin baleine
  pieuvre escargot papillon abeille araignée oiseau pingouin hibou canard grenouille tortue crocodile singe ours
  maison château tour pont église phare tente igloo moulin fusée avion bateau voiture vélo train camion moto
  hélicoptère sous-marin montgolfière tracteur ambulance robot ordinateur téléphone télévision lampe horloge
  parapluie lunettes chapeau chaussure chaussette pantalon cravate couronne clé cadenas marteau ciseaux crayon
  livre guitare piano trompette tambour ballon raquette trophée cadeau bougie gâteau pizza hamburger frites glace
  pomme banane cerise fraise ananas carotte champignon citrouille œuf fromage pain bonbon soleil lune étoile nuage
  pluie arc-en-ciel éclair neige bonhomme volcan montagne île plage arbre fleur cactus sapin feuille vague
  pirate fantôme sorcière dragon licorne sirène vampire roi princesse clown cowboy astronaute pompier docteur
  squelette cœur main pied œil nez bouche dent oreille bras escalier fenêtre porte lit chaise table baignoire
  toboggan balançoire cerf-volant échelle valise ancre trésor bouée parachute boussole loupe aimant`.split(/\s+/).filter(Boolean);
const DRAW_MS = 80000, PICK_MS = 15000, REVEAL_MS = 5000;
// Couleurs et épaisseurs (en unités du dessin : 1000 × 1000)
const INKS = ['#111111', '#e53935', '#1e88e5', '#43a047', '#fdd835', '#fb8c00', '#8e24aa', '#6d4c41', '#ffffff'];
const SIZES = [6, 14, 32];

export const norm = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const pick3 = () => {
  const w = new Set();
  while (w.size < 3) w.add(WORDS[Math.floor(Math.random() * WORDS.length)]);
  return [...w];
};

function choose(s) {
  s.phase = 'choose';
  s.drawer = s.t % s.n;
  s.turn = s.drawer;
  s.choices = pick3();
  s.word = null;
  s.strokes = [];
  s.found = Array(s.n).fill(false);
  s.gained = Array(s.n).fill(0);
  s.span = PICK_MS;
  s.deadline = Date.now() + PICK_MS;
}
function draw(s, i) {
  s.phase = 'draw';
  s.word = s.choices[i];
  s.span = DRAW_MS;
  s.deadline = Date.now() + DRAW_MS;
}
function reveal(s) {
  s.phase = 'reveal';
  s.span = REVEAL_MS;
  s.deadline = Date.now() + REVEAL_MS;
}

export function setup(n, options = {}) {
  const s = { n, t: 0, turns: n * (Number(options.rounds) || 2), scores: Array(n).fill(0), chat: [], winner: null };
  choose(s);
  return s;
}

export function waitingFor(s) {
  if (s.phase === 'draw') return s.found.map((f, p) => (!f && p !== s.drawer ? p : -1)).filter((p) => p >= 0);
  return [s.phase === 'choose' ? s.drawer : 0];
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  const isDrawer = p === s.drawer;
  if (mv?.pick != null) {
    if (s.phase !== 'choose' || !isDrawer || ![0, 1, 2].includes(mv.pick)) throw new Error('badMove');
    draw(s, mv.pick);
  } else if (mv?.stroke) {
    const { c, w, pts } = mv.stroke;
    const ok = Number.isInteger(c) && c >= 0 && c < INKS.length && Number.isInteger(w) && w >= 0 && w < SIZES.length
      && Array.isArray(pts) && pts.length >= 2 && pts.length <= 800 && pts.length % 2 === 0 && pts.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000);
    if (s.phase !== 'draw' || !isDrawer || !ok || s.strokes.length >= 500) throw new Error('badMove');
    s.strokes.push({ c, w, pts });
  } else if (mv?.undo || mv?.clear) {
    if (s.phase !== 'draw' || !isDrawer) throw new Error('badMove');
    if (mv.undo) s.strokes.pop();
    else s.strokes = [];
  } else if (mv?.guess != null) {
    const text = String(mv.guess).trim().slice(0, 40);
    if (s.phase !== 'draw' || isDrawer || s.found[p] || !text) throw new Error('badMove');
    if (norm(text) === norm(s.word)) {
      const rank = s.found.filter(Boolean).length;
      s.found[p] = true;
      s.gained[p] = Math.max(50, 100 - 15 * rank);
      s.gained[s.drawer] += 30;
      s.scores[p] += s.gained[p];
      s.scores[s.drawer] += 30;
      s.chat.push({ p, ok: true });
      if (s.found.every((f, q) => f || q === s.drawer)) reveal(s);
    } else s.chat.push({ p, text });
    s.chat = s.chat.slice(-30);
  } else if (mv?.skip) {
    if (s.phase !== 'draw' || !isDrawer) throw new Error('badMove');
    reveal(s);
  } else if (mv?.timeout && expired(s)) {
    // Fin du temps (envoyé par l'écran de l'hôte) : choix forcé, fin du dessin, ou tour suivant
    if (s.phase === 'choose') draw(s, 0);
    else if (s.phase === 'draw') reveal(s);
    else if (++s.t >= s.turns) {
      const best = Math.max(...s.scores), top = s.scores.filter((x) => x === best).length;
      s.winner = top > 1 ? 'draw' : s.scores.indexOf(best);
      s.deadline = 0;
    } else choose(s);
  } else throw new Error('badMove');
  return s;
}

// Le mot reste caché à ceux qui le cherchent encore ; les 3 choix, au seul dessinateur.
export function view(s, p) {
  const knows = p === s.drawer || s.phase === 'reveal' || s.winner != null || s.found[p];
  return {
    ...s,
    choices: p === s.drawer ? s.choices : null,
    word: s.word && (knows ? s.word : s.word.replace(/[^\s-]/g, '_')),
  };
}

export function status(s, { me, players }) {
  const name = String(players[s.drawer]?.name ?? '?').replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
  const tour = `Dessin ${s.t + 1} / ${s.turns}`;
  if (s.phase === 'choose') return me === s.drawer ? `<b>${tour} — choisis ton mot</b>` : `${tour} — ${name} choisit un mot…`;
  if (s.phase === 'draw') return me === s.drawer ? `<b>${tour} — dessine !</b>` : `${tour} — ${name} dessine, devine !`;
  return `${tour} — c'était « ${s.word} »`;
}
export const seat = (s, i) => `${s.scores[i]} pts${i === s.drawer ? ' ✏️' : s.found?.[i] ? ' ✅' : ''}`;
export const center = (s) => (s.phase === 'draw' ? '✏️' : s.phase === 'reveal' ? '🎉' : '🤔');

export const strings = { fr: { h_found: '{name} a trouvé ! 🎉', h_word: '« {w} » ({name} dessinait)' } };
export function describe(b, p, mv, s) {
  if (mv?.guess != null && s.found[p] && !b.found[p]) return { k: 'h_found' };
  if (b.phase === 'draw' && s.phase === 'reveal') return { k: 'h_word', p: b.drawer, a: { w: s.word } };
  return null;
}

// ----- Affichage -----
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const CSS = `
  .dz { display:flex; flex-direction:column; gap:8px; align-items:center; }
  .dz-word { font-size:1.4rem; font-weight:900; letter-spacing:.15em; text-align:center; }
  .dz-bar { height:8px; width:min(100%,420px); background:#8883; } .dz-bar i { display:block; height:100%; background:var(--accent); transition:width .25s linear; }
  .dz-canvas { width:min(100%,420px); aspect-ratio:1; background:#fff; touch-action:none; display:block; }
  .dz-tools { display:flex; flex-wrap:wrap; gap:4px; justify-content:center; }
  .dz-tools button { width:34px; height:34px; padding:0; border:2px solid #8886; }
  .dz-tools button.on { outline:3px solid var(--accent); outline-offset:1px; }
  .dz-tools .sz { width:auto; padding:0 8px; }
  .dz-chat { list-style:none; padding:0; margin:0; width:min(100%,420px); max-height:140px; overflow:auto; font-size:.9rem; }
  .dz-chat .ok { color:#43a047; font-weight:700; }
  .dz-guess { display:flex; gap:6px; width:min(100%,420px); } .dz-guess input { flex:1; min-width:0; }
  .dz-choices { display:flex; flex-wrap:wrap; gap:8px; justify-content:center; }`;

let pen = { c: 0, w: 1 }; // outil choisi par le dessinateur (gardé d'un dessin à l'autre)

function paint(cv, strokes) {
  const x = cv.getContext('2d'), k = cv.width / 1000;
  x.fillStyle = '#fff';
  x.fillRect(0, 0, cv.width, cv.height);
  x.lineCap = x.lineJoin = 'round';
  for (const st of strokes) {
    x.strokeStyle = INKS[st.c];
    x.lineWidth = SIZES[st.w] * k;
    x.beginPath();
    x.moveTo(st.pts[0] * k, st.pts[1] * k);
    for (let i = 2; i < st.pts.length; i += 2) x.lineTo(st.pts[i] * k, st.pts[i + 1] * k);
    if (st.pts.length === 2) x.lineTo(st.pts[0] * k + 0.1, st.pts[1] * k); // un simple point
    x.stroke();
  }
}

// La page est construite une fois par phase (key) : le trait en cours et le texte tapé ne sont pas
// perdus quand un autre joueur agit ; ensuite on ne met à jour que le dessin, le mot et la discussion.
export function render(s, el, { me, play, players }) {
  const drawer = me === s.drawer, key = `${s.t}:${s.phase}:${s.winner}`;
  if (el.dataset.key !== key || !el.querySelector('.dz')) {
    el.dataset.key = key;
    el.innerHTML = `<style>${CSS}</style><div class="dz">
      ${s.winner == null ? '<div class="dz-bar"><i data-bar></i></div>' : ''}
      <div class="dz-word"></div>
      ${s.phase === 'choose' && drawer ? `<div class="dz-choices">${s.choices.map((w, i) => `<button class="primary" data-pick="${i}">${esc(w)}</button>`).join('')}</div>` : ''}
      <canvas class="dz-canvas" width="840" height="840"></canvas>
      ${s.phase === 'draw' && drawer ? `<div class="dz-tools">
        ${INKS.map((c, i) => `<button data-c="${i}" style="background:${c}" aria-label="couleur ${i + 1}"></button>`).join('')}
        ${SIZES.map((_, i) => `<button class="sz" data-w="${i}">${['fin', 'moyen', 'gros'][i]}</button>`).join('')}
        <button class="sz" data-undo>↶ Annuler</button><button class="sz" data-clear>Effacer</button><button class="sz" data-skip>Passer</button></div>` : ''}
      ${s.phase === 'draw' && !drawer ? '<form class="dz-guess"><input maxlength="40" placeholder="Ta proposition…" autocomplete="off"><button class="primary">OK</button></form>' : ''}
      <ul class="dz-chat"></ul></div>`;
    el.querySelectorAll('[data-pick]').forEach((b) => (b.onclick = () => play({ pick: +b.dataset.pick })));
    const tools = el.querySelector('.dz-tools');
    if (tools) {
      const mark = () => tools.querySelectorAll('[data-c],[data-w]').forEach((b) => b.classList.toggle('on', +b.dataset.c === pen.c || +b.dataset.w === pen.w));
      tools.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => ((pen.c = +b.dataset.c), mark())));
      tools.querySelectorAll('[data-w]').forEach((b) => (b.onclick = () => ((pen.w = +b.dataset.w), mark())));
      tools.querySelector('[data-undo]').onclick = () => play({ undo: true });
      tools.querySelector('[data-clear]').onclick = () => play({ clear: true });
      tools.querySelector('[data-skip]').onclick = () => play({ skip: true });
      mark();
      drawing(el.querySelector('.dz-canvas'), () => el._strokes ?? [], play);
    }
    const form = el.querySelector('.dz-guess');
    if (form) {
      form.onsubmit = (e) => {
        e.preventDefault();
        const input = form.querySelector('input');
        if (input.value.trim()) play({ guess: input.value });
        input.value = '';
      };
      form.querySelector('input').focus();
    }
  }
  // Mises à jour légères
  el._strokes = s.strokes;
  if (!el._drawingNow) paint(el.querySelector('.dz-canvas'), s.strokes);
  const word = s.phase === 'choose' ? (drawer ? 'Choisis un mot' : '…') : s.word ?? '';
  el.querySelector('.dz-word').textContent = word;
  if (s.phase === 'draw' && s.found[me] && !drawer) el.querySelector('.dz-guess')?.remove();
  const chat = el.querySelector('.dz-chat');
  chat.innerHTML = s.chat.map((m) => `<li class="${m.ok ? 'ok' : ''}"><b>${esc(players[m.p]?.name ?? '?')}</b> ${m.ok ? 'a trouvé !' : esc(m.text)}</li>`).join('')
    + (s.phase === 'reveal' ? `<li class="ok">C'était « ${esc(s.word)} »</li>` : '');
  chat.scrollTop = chat.scrollHeight;
  countdown(el, s, me, () => play({ timeout: true }));
}

// Dessin au doigt / à la souris : le trait s'affiche tout de suite chez soi, puis part en un coup.
function drawing(cv, strokes, play) {
  let pts = null;
  const at = (e) => {
    const r = cv.getBoundingClientRect();
    return [Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1000), Math.round(Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)) * 1000)];
  };
  cv.onpointerdown = (e) => {
    cv.setPointerCapture(e.pointerId);
    pts = at(e);
    cv.parentElement.parentElement._drawingNow = true;
  };
  cv.onpointermove = (e) => {
    if (!pts) return;
    const [x, y] = at(e), n = pts.length;
    if (Math.hypot(x - pts[n - 2], y - pts[n - 1]) < 6 || n >= 800) return;
    pts.push(x, y);
    paint(cv, [...strokes(), { c: pen.c, w: pen.w, pts }]);
  };
  cv.onpointerup = cv.onpointercancel = () => {
    if (!pts) return;
    const stroke = { c: pen.c, w: pen.w, pts };
    pts = null;
    cv.parentElement.parentElement._drawingNow = false;
    paint(cv, [...strokes(), stroke]); // reste affiché en attendant l'état renvoyé par l'hôte
    play({ stroke });
  };
}
