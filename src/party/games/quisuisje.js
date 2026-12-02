// Qui suis-je ? : chacun a un mot secret que tous voient sauf lui ; questions oui/non pour le deviner.
const W = {
  animals: 'chat/cat chien/dog lion/lion éléphant/elephant girafe/giraffe pingouin/penguin requin/shark serpent/snake grenouille/frog vache/cow cochon/pig cheval/horse lapin/rabbit souris/mouse aigle/eagle hibou/owl abeille/bee araignée/spider tortue/turtle crocodile/crocodile singe/monkey ours/bear loup/wolf renard/fox dauphin/dolphin baleine/whale poule/chicken canard/duck kangourou/kangaroo zèbre/zebra escargot/snail papillon/butterfly pieuvre/octopus chameau/camel mouton/sheep',
  objects: 'téléphone/phone parapluie/umbrella chaise/chair lampe/lamp ciseaux/scissors fourchette/fork brosse_à_dents/toothbrush montre/watch clé/key livre/book guitare/guitar vélo/bike voiture/car avion/plane bougie/candle miroir/mirror oreiller/pillow ballon/ball chapeau/hat lunettes/glasses télévision/television frigo/fridge marteau/hammer crayon/pencil valise/suitcase échelle/ladder bouteille/bottle horloge/clock tasse/cup chaussette/sock sac/bag ordinateur/computer',
  food: 'pizza/pizza banane/banana pomme/apple fraise/strawberry chocolat/chocolate fromage/cheese pain/bread croissant/croissant carotte/carrot tomate/tomato pâtes/pasta riz/rice oeuf/egg glace/ice_cream hamburger/hamburger frites/fries soupe/soup crêpe/pancake citron/lemon ananas/pineapple pastèque/watermelon champignon/mushroom poulet/chicken salade/salad gâteau/cake bonbon/candy miel/honey yaourt/yogurt café/coffee lait/milk',
  jobs: 'médecin/doctor pompier/firefighter policier/police_officer boulanger/baker cuisinier/cook professeur/teacher pilote/pilot astronaute/astronaut facteur/postman dentiste/dentist vétérinaire/vet coiffeur/hairdresser plombier/plumber fermier/farmer pêcheur/fisherman magicien/magician chanteur/singer peintre/painter jardinier/gardener mécanicien/mechanic juge/judge infirmier/nurse architecte/architect photographe/photographer clown/clown pirate/pirate chevalier/knight détective/detective boucher/butcher serveur/waiter',
  // Listes en « | » : noms à plusieurs mots ; « fr/en » si le nom change selon la langue.
  games: 'Mario|Luigi|Peach|Bowser|Yoshi|Donkey Kong|Zelda|Link|Kirby|Samus|Pikachu|Pokémon|Sonic|Pac-Man|Tetris|Minecraft|Creeper|Fortnite|Among Us|Roblox|GTA|Street Fighter|Lara Croft|Kratos|Master Chief|Rayman|Lapins Crétins/Rabbids|Crash Bandicoot|Spyro|Animal Crossing|Les Sims/The Sims|Professeur Layton/Professor Layton|Mega Man|Space Invaders',
  cartoons: 'Mickey|Minnie|Donald|Dingo/Goofy|Bugs Bunny|Titi/Tweety|Bob l\'éponge/SpongeBob|Homer Simpson|Bart Simpson|Scooby-Doo|Tom|Jerry|Shrek|Winnie l\'ourson/Winnie the Pooh|Tintin|Astérix|Obélix|Schtroumpf/Smurf|Barbapapa|Peppa Pig|Dora|Garfield|Snoopy|Popeye|Woody|Buzz l\'Éclair/Buzz Lightyear|Nemo|Simba|Elsa|Olaf|Stitch|Totoro|Goku|Naruto|Luffy|Pat\'Patrouille/Paw Patrol',
  actors: 'Brad Pitt|Leonardo DiCaprio|Tom Cruise|Johnny Depp|Will Smith|Tom Hanks|Keanu Reeves|Morgan Freeman|Dwayne Johnson|Jackie Chan|Arnold Schwarzenegger|Sylvester Stallone|Charlie Chaplin|Robert De Niro|Al Pacino|Scarlett Johansson|Angelina Jolie|Meryl Streep|Julia Roberts|Emma Watson|Daniel Radcliffe|Margot Robbie|Zendaya|Jean Dujardin|Omar Sy|Gérard Depardieu|Louis de Funès|Jean Reno|Jean-Paul Belmondo|Marion Cotillard|Audrey Tautou|Sophie Marceau|Christian Clavier|Kad Merad|Dany Boon',
};
const entry = (x, last) => { const [fr, en = fr] = x.replace(/_/g, ' ').split('/'); return { fr, en, ...(last ? { last: 1 } : {}) }; };
// Pour les acteurs, le nom de famille seul suffit (« DiCaprio »).
const CATS = Object.fromEntries(Object.entries(W).map(([k, v]) => [k, v.split(v.includes('|') ? '|' : ' ').map(x => entry(x, k === 'actors'))]));
const CAT_LABEL = { animals: { fr: 'Animaux', en: 'Animals' }, objects: { fr: 'Objets', en: 'Objects' }, food: { fr: 'Nourriture', en: 'Food' }, jobs: { fr: 'Métiers', en: 'Jobs' },
  games: { fr: 'Jeux vidéo', en: 'Video games' }, cartoons: { fr: 'Dessins animés', en: 'Cartoons' }, actors: { fr: 'Acteurs', en: 'Actors' },
  mix: { fr: 'Mélange', en: 'Mix' }, custom: { fr: '✍️ Nos propres mots', en: '✍️ Our own words' } };

export const meta = {
  id: 'quisuisje',
  name: { fr: 'Qui suis-je ?', en: 'Who Am I?' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: {
    fr: 'Tout le monde voit votre mot, sauf vous. Posez des questions oui/non pour le deviner.',
    en: 'Everyone sees your word except you. Ask yes/no questions to guess it.',
  },
  options: [{ id: 'cat', label: { fr: 'Thème', en: 'Theme' }, choices: ['mix', 'animals', 'objects', 'food', 'jobs', 'games', 'cartoons', 'actors', 'custom'].map(id => ({ id, label: CAT_LABEL[id] })) }],
  rules: {
    fr: `<p>Chaque joueur reçoit un mot secret selon le thème choisi (animaux, objets, nourriture, métiers, jeux vidéo, dessins animés, acteurs, ou un mélange). <b>Tout le monde voit votre mot, sauf vous.</b></p>
      <p><b>✍️ Nos propres mots :</b> en début de partie, chacun écrit 1 à 5 mots en secret. Ils sont mélangés et distribués ; personne ne reçoit un mot qu'il a écrit (sauf si c'est impossible).</p>
      <p><b>À votre tour :</b> posez une question fermée (« Est-ce que je vis dans l'eau ? »). Les autres répondent Oui, Non ou Je ne sais pas. <b>Si la majorité répond Oui, vous pouvez reposer une question.</b> Sinon, proposez un mot ou passez. Vous pouvez aussi proposer un mot directement, sans question.</p>
      <p>Une proposition fausse termine votre tour. Les fautes d'accent ou de frappe légères sont acceptées, en français comme en anglais.</p>
      <p>Le premier à trouver gagne ; la partie continue pour classer les autres, jusqu'à ce qu'il ne reste qu'un joueur.</p>`,
    en: `<p>Each player gets a secret word from the chosen theme (animals, objects, food, jobs, video games, cartoons, actors, or a mix). <b>Everyone sees your word except you.</b></p>
      <p><b>✍️ Our own words:</b> at the start, everyone secretly writes 1 to 5 words. They are shuffled and dealt; nobody gets a word they wrote (unless impossible).</p>
      <p><b>On your turn:</b> ask a yes/no question ("Do I live in water?"). The others answer Yes, No or Don't know. <b>If most answer Yes, you may ask again.</b> Otherwise guess a word or pass. You may also guess straight away without asking.</p>
      <p>A wrong guess ends your turn. Small accent or typing mistakes are accepted, in French or English.</p>
      <p>The first to find their word wins; the game goes on to rank the others until only one player is left.</p>`,
  },
  icon: `<svg viewBox="0 0 120 80"><circle cx="60" cy="52" r="22" fill="#ffcc80"/><rect x="34" y="8" width="52" height="24" rx="4" fill="#fff" stroke="#0004" stroke-width="2" transform="rotate(-6 60 20)"/>
    <text x="60" y="26" font-size="16" font-weight="800" text-anchor="middle" fill="#5e35b1" transform="rotate(-6 60 20)">???</text>
    <circle cx="52" cy="50" r="3" fill="#333"/><circle cx="68" cy="50" r="3" fill="#333"/><path d="M52 61 q8 6 16 0" stroke="#333" stroke-width="3" fill="none"/></svg>`,
};

export const strings = {
  fr: {
    yourWord: 'Votre mot', hidden: '❓ caché', ask: 'Poser la question', guess: 'Proposer', pass: 'Passer', qPh: 'Ex. : Est-ce que je suis un animal ?', gPh: 'Votre réponse…',
    yes: 'Oui', no: 'Non', maybe: 'Je ne sais pas', askTurn: 'À vous : posez une question ou proposez un mot', decide: 'Proposez un mot ou passez',
    answerQ: '{name} demande : « {q} »', theirWord: 'Son mot : {w}', waitAnswers: 'En attente des réponses…', turnOf: 'Au tour de {name}', found: 'trouvé',
    myQs: 'Vos questions', theme: 'Thème : {c}', rank: '#{n}', badText: 'Texte invalide', wrong: 'Raté',
    h_ask: '❔ {name} : « {q} »', h_ans: '{name} répond {r}', h_res: '➡️ {y} oui · {n} non · {m} ?', h_ok: '🎉 {name} trouve : {w} !', h_ko: '❌ {name} propose « {g} »', h_pass: '{name} passe',
    again: '👍 Majorité de oui : vous pouvez reposer une question, proposer un mot ou passer', writeWords: 'Écrivez 1 à 5 mots secrets (un par ligne) : ils seront distribués aux autres',
    send: 'Valider mes mots', wordsDone: '✅ prêt', wordsWait: '✍️ écrit…', waitWords: 'En attente des mots des autres…', h_words: '✍️ {name} a écrit ses mots', badWords: 'Entre 1 et 5 mots de 40 caractères maximum',
  },
  en: {
    yourWord: 'Your word', hidden: '❓ hidden', ask: 'Ask', guess: 'Guess', pass: 'Pass', qPh: 'E.g.: Am I an animal?', gPh: 'Your guess…',
    yes: 'Yes', no: 'No', maybe: "Don't know", askTurn: 'Your turn: ask a question or guess', decide: 'Guess a word or pass',
    answerQ: '{name} asks: “{q}”', theirWord: 'Their word: {w}', waitAnswers: 'Waiting for answers…', turnOf: "{name}'s turn", found: 'found',
    myQs: 'Your questions', theme: 'Theme: {c}', rank: '#{n}', badText: 'Invalid text', wrong: 'Wrong',
    h_ask: '❔ {name}: “{q}”', h_ans: '{name} answers {r}', h_res: '➡️ {y} yes · {n} no · {m} ?', h_ok: '🎉 {name} finds: {w}!', h_ko: '❌ {name} guesses “{g}”', h_pass: '{name} passes',
    again: '👍 Mostly yes: you may ask again, guess or pass', writeWords: 'Write 1 to 5 secret words (one per line): they will be dealt to the others',
    send: 'Submit my words', wordsDone: '✅ ready', wordsWait: '✍️ writing…', waitWords: 'Waiting for the others’ words…', h_words: '✍️ {name} wrote their words', badWords: 'Between 1 and 5 words, 40 characters max',
  },
};

// Comparaison tolérante : minuscules, sans accents ni article, pluriel en -s ignoré, une faute de frappe permise (5 lettres et plus).
export const norm = x => String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe')
  .replace(/^((le|la|les|un|une|des|the|a|an)\s+|l')/, '').replace(/[^a-z]/g, '').replace(/s$/, '');
function dist(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
  return d[a.length][b.length];
}
export const matches = (guess, w) => [w.fr, w.en, ...(w.last ? [w.fr.split(' ').slice(1).join(' ')] : [])].some(x => { const a = norm(guess), b = norm(x); return a === b || (b.length >= 5 && dist(a, b) <= 1); });

const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const text = x => { if (typeof x !== 'string' || !x.trim() || x.length > 120) throw new Error('badText'); return x.trim(); };

export function setup(n, { cat = 'mix' } = {}) {
  const custom = cat === 'custom', pool = cat in CATS ? CATS[cat] : Object.values(CATS).flat();
  return {
    n, cat: custom || cat in CATS ? cat : 'mix', words: custom ? Array(n).fill(null) : shuffle([...pool]).slice(0, n), subs: custom ? Array(n).fill(null) : null, pool: null,
    found: Array(n).fill(null), turn: 0, phase: custom ? 'words' : 'ask', q: null, answers: {}, again: false,
    asked: Array.from({ length: n }, () => []), tried: Array.from({ length: n }, () => []), winner: null,
  };
}

// Distribue les mots écrits par les joueurs : on retente le mélange pour que personne ne reçoive les siens.
function deal(s) {
  const all = s.subs.flatMap((ws, a) => ws.map(w => ({ w, a })));
  let pick = [];
  for (let k = 0; k < 200; k++) {
    pick = shuffle([...all]).slice(0, s.n);
    if (pick.every((x, i) => x.a !== i)) break;
  }
  s.words = pick.map(x => ({ fr: x.w, en: x.w }));
  s.pool = all.map(x => x.w).sort();
  s.phase = 'ask';
}

const others = s => [...Array(s.n).keys()].filter(i => i !== s.turn);
function next(s) {
  s.phase = 'ask'; s.q = null; s.answers = {}; s.again = false;
  const left = s.found.filter(x => x == null).length;
  if (left <= 1) { s.winner = s.found.indexOf(1); return; }
  do s.turn = (s.turn + 1) % s.n; while (s.found[s.turn] != null);
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  if (s.winner != null) throw new Error('notYourTurn');
  if (s.phase === 'words') {
    if (s.subs[p] != null) throw new Error('notYourTurn');
    const ws = Array.isArray(mv?.words) ? mv.words.map(w => (typeof w === 'string' ? w.trim() : '')).filter(Boolean) : [];
    if (!ws.length || ws.length > 5 || ws.some(w => w.length > 40)) throw new Error('badWords');
    s.subs[p] = ws;
    if (s.subs.every(Boolean)) deal(s);
    return s;
  }
  if (s.phase === 'answer') {
    if (p === s.turn || s.answers[p] != null) throw new Error('notYourTurn');
    if (!['yes', 'no', 'maybe'].includes(mv?.answer)) throw new Error('badMove');
    s.answers[p] = mv.answer;
    if (others(s).every(i => s.answers[i] != null)) {
      const c = k => Object.values(s.answers).filter(a => a === k).length;
      s.asked[s.turn].push({ q: s.q, y: c('yes'), n: c('no'), m: c('maybe') });
      s.again = c('yes') * 2 > s.n - 1; // majorité de oui : droit de reposer une question
      s.phase = 'decide';
    }
    return s;
  }
  if (p !== s.turn) throw new Error('notYourTurn');
  if (mv?.ask != null && (s.phase === 'ask' || (s.phase === 'decide' && s.again))) { s.q = text(mv.ask); s.phase = 'answer'; s.answers = {}; s.again = false; return s; }
  if (mv === 'pass' && s.phase === 'decide') { next(s); return s; }
  if (mv?.guess != null) {
    s.last = { p, g: text(mv.guess), ok: matches(mv.guess, s.words[p]) };
    if (!s.last.ok) s.tried[p].push(s.last.g);
    if (s.last.ok) s.found[p] = s.found.filter(x => x != null).length + 1;
    next(s);
    return s;
  }
  throw new Error('badMove');
}

export const waitingFor = s => (s.phase === 'words' ? [...Array(s.n).keys()].filter(i => s.subs[i] == null)
  : s.phase === 'answer' ? others(s).filter(i => s.answers[i] == null) : [s.turn]);

// Votre propre mot reste caché tant que vous ne l'avez pas trouvé ; les mots écrits par les autres aussi.
// shortcut: la liste triée des mots écrits (pool) reste visible pour que les fantômes puissent deviner ; à retirer si on veut l'empêcher.
export const view = (s, me) => ({
  ...s, words: s.words.map((w, i) => (i === me && s.found[i] == null && s.winner == null ? null : w)),
  subs: s.subs && s.subs.map((ws, i) => (i === me ? ws : ws && ws.length)),
});

// Le fantôme répond « je ne sais pas » et devine au hasard parmi les mots possibles qu'il ne voit pas sur les autres.
export function bot(s, p) {
  if (s.phase === 'words') return { words: shuffle(Object.values(CATS).flat()).slice(0, 3).map(w => w.fr) };
  if (s.phase === 'answer') return { answer: 'maybe' };
  if (s.phase === 'ask' && Math.random() < 0.05) return { ask: '?' };
  const seen = s.words.filter(Boolean).map(w => w.fr);
  const all = s.pool ? s.pool.map(fr => ({ fr })) : CATS[s.cat] ?? Object.values(CATS).flat();
  let pool = all.filter(w => !s.tried[p].includes(w.fr) && !seen.includes(w.fr));
  if (!pool.length) pool = all;
  return { guess: pool[Math.floor(Math.random() * pool.length)].fr };
}

const esc = x => String(x).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const langOf = t => (t('pass') === 'Passer' ? 'fr' : 'en');

export function status(s, { me, t, players, colors }) {
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  if (s.phase === 'words') return s.subs[me] == null ? `<b>${t('writeWords')}</b>` : t('waitWords');
  if (s.phase === 'answer') return s.turn === me ? t('waitAnswers') : t('answerQ', { name: name(s.turn), q: esc(s.q) });
  return s.turn === me ? `<b>${t(s.phase === 'decide' ? (s.again ? 'again' : 'decide') : 'askTurn')}</b>` : t('turnOf', { name: name(s.turn) });
}

const CSS = `
  .qs-box { border:1px solid #8884; border-radius:12px; padding:12px; margin-bottom:12px; }
  .qs-heads { display:grid; grid-template-columns:repeat(auto-fill,minmax(150px,1fr)); gap:10px; }
  .qs-head { border-radius:12px; padding:10px; text-align:center; background:#8881; border-top:6px solid; }
  .qs-head.turn { outline:2px solid var(--accent); }
  .qs-tag { display:inline-block; background:#fff; color:#4527a0; font-weight:800; padding:6px 10px; border-radius:6px; transform:rotate(-3deg);
    box-shadow:0 2px 4px #0005; margin:6px 0; font-size:1.05rem; animation:qs-in .4s ease-out; }
  .qs-tag.me { background:#ffd54f; color:#333; }
  .qs-head.found .qs-tag { background:#66bb6a; color:#fff; }
  @keyframes qs-in { from { transform:rotate(-30deg) scale(.4); opacity:0 } }
  .qs-row { display:flex; gap:8px; flex-wrap:wrap; margin-top:8px; }
  .qs-row input { flex:1; min-width:180px; }
  .qs-big { font-size:1.15rem; padding:10px 18px; }
  .qs-q { font-size:1.2rem; font-weight:600; margin:4px 0 10px; }
  .qs-list { margin:0; padding-left:18px; }
`;

let draft = { ask: '', guess: '' }; // texte en cours de saisie, conservé entre deux rafraîchissements

export function render(s, el, { me, play, t, players, colors }) {
  const lang = langOf(t);
  const name = i => `<span style="color:${colors[i]}">●</span> ${esc(players[i]?.name ?? '?')}`;
  const word = w => esc(w[lang]);
  const heads = s.words.map((w, i) => `<div class="qs-head ${i === s.turn && s.winner == null ? 'turn' : ''} ${s.found[i] ? 'found' : ''}" style="border-color:${colors[i]}">
      <div>${name(i)}</div><div class="qs-tag ${i === me ? 'me' : ''}">${s.phase === 'words' ? t(s.subs[i] != null ? 'wordsDone' : 'wordsWait') : w ? word(w) : t('hidden')}</div>
      <div>${s.found[i] ? `🎉 ${t('rank', { n: s.found[i] })}` : ''}</div></div>`).join('');

  let ctl = '';
  const mine = s.winner == null && s.turn === me;
  if (s.phase === 'words') {
    ctl = s.subs[me] == null ? `<b>${t('writeWords')}</b><textarea id="qs-words" rows="5" style="width:100%;margin-top:8px">${esc(draft.words ?? '')}</textarea>
      <div class="qs-row"><button class="primary" data-words>${t('send')}</button></div>` : `✅ ${s.subs[me].map(esc).join(', ')}<br>${t('waitWords')}`;
  } else if (s.phase === 'answer' && me !== s.turn && s.answers[me] == null && s.winner == null) {
    ctl = `<div class="qs-q">${t('answerQ', { name: name(s.turn), q: esc(s.q) })}</div><div>${t('theirWord', { w: `<b>${word(s.words[s.turn])}</b>` })}</div>
      <div class="qs-row"><button class="qs-big primary" data-a="yes">👍 ${t('yes')}</button><button class="qs-big" data-a="no">👎 ${t('no')}</button><button class="qs-big" data-a="maybe">🤷 ${t('maybe')}</button></div>`;
  } else if (mine && s.phase === 'ask') {
    ctl = `<b>${t('askTurn')}</b><div class="qs-row"><input id="qs-ask" maxlength="120" placeholder="${esc(t('qPh'))}" value="${esc(draft.ask)}"><button class="primary" data-ask>${t('ask')}</button></div>
      <div class="qs-row"><input id="qs-guess" maxlength="120" placeholder="${esc(t('gPh'))}" value="${esc(draft.guess)}"><button data-guess>${t('guess')}</button></div>`;
  } else if (mine && s.phase === 'decide') {
    const a = s.asked[me].at(-1);
    ctl = `<div class="qs-q">« ${esc(a.q)} » → 👍 ${a.y} · 👎 ${a.n} · 🤷 ${a.m}</div><b>${t(s.again ? 'again' : 'decide')}</b>
      ${s.again ? `<div class="qs-row"><input id="qs-ask" maxlength="120" placeholder="${esc(t('qPh'))}" value="${esc(draft.ask)}"><button class="primary" data-ask>${t('ask')}</button></div>` : ''}
      <div class="qs-row"><input id="qs-guess" maxlength="120" placeholder="${esc(t('gPh'))}" value="${esc(draft.guess)}"><button class="primary" data-guess>${t('guess')}</button><button data-pass>${t('pass')}</button></div>`;
  } else if (s.phase === 'answer' && s.winner == null) {
    ctl = `<div class="qs-q">${t('answerQ', { name: name(s.turn), q: esc(s.q) })}</div>${t('waitAnswers')} ${Object.keys(s.answers).length}/${s.n - 1}`;
  }
  const qs = s.asked[me]?.length || s.tried[me]?.length ? `<div class="qs-box"><h3 style="margin-top:0">${t('myQs')}</h3><ol class="qs-list">${s.asked[me].map(a =>
    `<li>${esc(a.q)} → 👍 ${a.y} · 👎 ${a.n} · 🤷 ${a.m}</li>`).join('')}</ol>${s.tried[me].length ? `<p>❌ ${s.tried[me].map(esc).join(', ')}</p>` : ''}</div>` : '';

  el.innerHTML = `<style>${CSS}</style><p>${t('theme', { c: CAT_LABEL[s.cat][lang] })}</p>${ctl ? `<div class="qs-box">${ctl}</div>` : ''}<div class="qs-box"><div class="qs-heads">${heads}</div></div>${qs}`;

  const ask = el.querySelector('#qs-ask'), guess = el.querySelector('#qs-guess');
  if (ask) ask.oninput = () => (draft.ask = ask.value);
  if (guess) guess.oninput = () => (draft.guess = guess.value);
  const send = (k, inp) => { if (!inp.value.trim()) return inp.focus(); draft[k] = ''; play({ [k]: inp.value }); };
  el.querySelector('[data-ask]')?.addEventListener('click', () => send('ask', ask));
  el.querySelector('[data-guess]')?.addEventListener('click', () => send('guess', guess));
  ask?.addEventListener('keydown', e => { if (e.key === 'Enter') send('ask', ask); });
  guess?.addEventListener('keydown', e => { if (e.key === 'Enter') send('guess', guess); });
  el.querySelector('[data-pass]')?.addEventListener('click', () => play('pass'));
  const wa = el.querySelector('#qs-words');
  if (wa) wa.oninput = () => (draft.words = wa.value);
  el.querySelector('[data-words]')?.addEventListener('click', () => {
    const ws = wa.value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!ws.length || ws.length > 5 || ws.some(w => w.length > 40)) { alert(t('badWords')); return; }
    draft.words = '';
    play({ words: ws });
  });
  el.querySelectorAll('[data-a]').forEach(b => (b.onclick = () => play({ answer: b.dataset.a })));
}

export const seat = (s, i) => (s.phase === 'words' ? (s.subs[i] != null ? '✅' : '✍️') : s.found[i] ? `🎉 #${s.found[i]}` : `❔ ${s.asked[i].length}`);

export function describe(b, p, mv, a) {
  const R = { yes: { fr: 'oui', en: 'yes' }, no: { fr: 'non', en: 'no' }, maybe: { fr: '?', en: '?' } };
  if (mv?.words) return { k: 'h_words' };
  if (mv?.ask != null) return { k: 'h_ask', a: { q: a.q } };
  if (mv?.answer) {
    const out = [{ k: 'h_ans', a: { r: R[mv.answer] } }];
    if (a.phase === 'decide') { const x = a.asked[a.turn].at(-1); out.push({ p: null, k: 'h_res', a: { y: x.y, n: x.n, m: x.m } }); }
    return out;
  }
  if (mv === 'pass') return { k: 'h_pass' };
  return a.last.ok ? { k: 'h_ok', a: { w: a.words[p] } } : { k: 'h_ko', a: { g: a.last.g } };
}

export const center = (s, { t }) => (s.phase === 'answer' || s.phase === 'decide') && s.q ? `<span style="font-size:1.1rem">❔ ${esc(s.q.length > 40 ? s.q.slice(0, 40) + '…' : s.q)}</span>` : '🤔';
