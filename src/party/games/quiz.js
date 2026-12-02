import { QUESTIONS } from './lib/quiz-questions.js';
import { countdown, expired } from './lib/timer.js';

// Quiz : tout le monde répond en même temps à des questions à 4 choix ; bonne réponse = 100 points,
// plus un bonus de rapidité. Les fantômes répondent au hasard.
export const meta = {
  id: 'quiz',
  name: { fr: 'Quiz', en: 'Quiz' },
  bgg: null,
  minPlayers: 1,
  maxPlayers: 12,
  summary: { fr: 'Culture générale : tout le monde répond en même temps, les plus rapides marquent plus.' },
  options: [{ id: 'count', label: { fr: 'Questions' }, choices: ['10', '15', '20'].map((id) => ({ id, label: { fr: `${id} questions` } })) }],
  rules: {
    fr: `<p>Une question s'affiche chez tout le monde avec 4 réponses possibles. Tu as <b>20 secondes</b> pour choisir.</p>
      <p><b>Bonne réponse</b> : 100 points, plus jusqu'à 50 points de bonus si tu réponds vite. Mauvaise réponse ou pas de réponse : 0.</p>
      <p>Après chaque question, la bonne réponse et les points de chacun s'affichent quelques secondes, puis on passe à la suivante.</p>
      <p>Le plus haut score à la fin gagne. Les fantômes répondent au hasard.</p>`,
  },
  icon: `<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#6a1b9a"/>
    <rect x="12" y="52" width="36" height="16" fill="#e53935"/><rect x="52" y="52" width="36" height="16" fill="#1e88e5"/>
    <rect x="12" y="72" width="36" height="16" fill="#fdd835"/><rect x="52" y="72" width="36" height="16" fill="#43a047"/>
    <text x="50" y="40" font-size="34" font-weight="900" text-anchor="middle" fill="#fff">?!</text></svg>`,
};

const ANSWER_MS = 20000, REVEAL_MS = 5000;
const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function ask(s) {
  s.phase = 'question';
  s.perm = shuffle([0, 1, 2, 3]); // choix affichés : QUESTIONS[q][1 + perm[k]] ; bonne réponse : perm[k] === 0
  s.answers = Array(s.n).fill(null);
  s.t0 = Date.now();
  s.span = ANSWER_MS;
  s.deadline = s.t0 + ANSWER_MS;
}

export function setup(n, options = {}) {
  const count = Math.min(QUESTIONS.length, Number(options.count) || 10);
  const s = { n, qs: shuffle([...QUESTIONS.keys()]).slice(0, count), i: 0, scores: Array(n).fill(0), gained: Array(n).fill(0), turn: null, winner: null };
  ask(s);
  return s;
}

function reveal(s) {
  s.phase = 'reveal';
  s.gained = s.answers.map((a) => (a && s.perm[a.k] === 0 ? 100 + Math.round(50 * Math.max(0, 1 - a.ms / ANSWER_MS)) : 0));
  s.gained.forEach((g, p) => (s.scores[p] += g));
  s.span = REVEAL_MS;
  s.deadline = Date.now() + REVEAL_MS;
}

export const waitingFor = (s) => (s.phase === 'question' ? s.answers.map((a, p) => (a ? -1 : p)).filter((p) => p >= 0) : [0]);

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (mv?.answer != null) {
    const k = mv.answer;
    if (s.phase !== 'question' || s.answers[p] || !Number.isInteger(k) || k < 0 || k > 3) throw new Error('badMove');
    s.answers[p] = { k, ms: Date.now() - s.t0 };
    if (s.answers.every(Boolean)) reveal(s);
    return s;
  }
  if (mv?.timeout && s.phase === 'question' && expired(s)) return reveal(s), s;
  // Question suivante : l'hôte (joueur 0), à la fin de l'affichage de la réponse
  if (mv?.next && s.phase === 'reveal' && p === 0) {
    if (++s.i >= s.qs.length) {
      const best = Math.max(...s.scores), top = s.scores.filter((x) => x === best).length;
      s.winner = top > 1 ? 'draw' : s.scores.indexOf(best);
      s.deadline = 0;
    } else ask(s);
    return s;
  }
  throw new Error('badMove');
}

// Pendant une question, on ne voit pas les réponses des autres (seulement qui a répondu).
export const view = (s, p) => (s.phase !== 'question' ? s : { ...s, answers: s.answers.map((a, q) => (a && q !== p ? { k: -1 } : a)) });

export const bot = (s) => (s.phase === 'question' ? { answer: Math.floor(Math.random() * 4) } : { next: true });

export function status(s) {
  return s.phase === 'question' ? `Question ${s.i + 1} / ${s.qs.length}` : `Réponse — question ${s.i + 1} / ${s.qs.length}`;
}
export const seat = (s, i) => `${s.scores[i]} pts${s.phase === 'question' && s.answers[i] ? ' ✅' : ''}`;
export const center = (s) => `${s.i + 1}/${s.qs.length}`;

export const strings = { fr: { h_answer: '{name} a répondu' } };
export const describe = (b, p, mv) => (mv?.answer != null ? { k: 'h_answer' } : null);

const COLORS = ['#e53935', '#1e88e5', '#f9a825', '#43a047'];
const esc = (x) => String(x).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export function render(s, el, { me, play, players }) {
  const q = QUESTIONS[s.qs[Math.min(s.i, s.qs.length - 1)]], mine = s.answers[me];
  const choice = (k) => q[1 + s.perm[k]];
  const done = s.winner != null;
  const buttons = s.perm.map((_, k) => {
    const good = s.phase === 'reveal' && s.perm[k] === 0, picked = mine?.k === k;
    const who = s.phase === 'reveal' ? s.answers.map((a, p) => (a?.k === k ? esc(players[p]?.name ?? '?') : null)).filter(Boolean).join(', ') : '';
    return `<button class="qz-a ${good ? 'good' : ''} ${picked ? 'picked' : ''}" data-k="${k}" style="--c:${COLORS[k]}"
      ${s.phase === 'question' && !mine && !done ? '' : 'disabled'}>${good ? '✔ ' : ''}${esc(choice(k))}${who ? `<small>${who}</small>` : ''}</button>`;
  }).join('');
  el.innerHTML = `<style>
    .qz-q { font-size:1.25rem; font-weight:800; text-align:center; margin:12px 0; }
    .qz-bar { height:8px; background:#8883; } .qz-bar i { display:block; height:100%; background:var(--accent); transition:width .25s linear; }
    .qz-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin:12px 0; }
    .qz-a { background:var(--c) !important; color:#fff !important; border:0 !important; min-height:72px; font-size:1rem; display:flex; flex-direction:column; justify-content:center; gap:4px; }
    .party .qz-a:disabled { opacity:.4; } .party .qz-a.picked { opacity:1; outline:4px solid #fff; outline-offset:-4px; }
    .party .qz-a.good { opacity:1; box-shadow:0 0 0 4px #fff, 0 0 18px #fff8; } .qz-a small { font-weight:500; font-size:.8rem; }
    .qz-info { text-align:center; } .qz-gain { color:var(--accent); font-weight:800; }
  </style>
  ${done ? '' : `<div class="qz-bar"><i data-bar></i></div>`}
  <p class="qz-q">${esc(q[0])}</p>
  <div class="qz-grid">${buttons}</div>
  <p class="qz-info">${done ? '' : s.phase === 'question'
    ? (mine ? 'Réponse envoyée, on attend les autres…' : `<span data-left></span> s`)
    : (s.gained[me] ? `<span class="qz-gain">+${s.gained[me]} points !</span>` : 'Pas de point cette fois.')}</p>`;
  el.querySelectorAll('.qz-a:not(:disabled)').forEach((b) => b.addEventListener('click', () => play({ answer: +b.dataset.k })));
  countdown(el, s, me, () => play(s.phase === 'question' ? { timeout: true } : { next: true }));
}
