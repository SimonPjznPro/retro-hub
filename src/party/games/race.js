// Course Folle : courses au dé, chaque joueur reçoit une main de coureurs (1 par course + 1) et en choisit un par course.
// Coureurs et pouvoirs originaux.
export const meta = {
  id: 'race',
  name: { fr: 'Course Folle', en: 'Crazy Race' },
  bgg: null,
  minPlayers: 2,
  maxPlayers: 10,
  summary: {
    fr: 'Course au dé avec 30 coureurs aux pouvoirs farfelus.',
    en: 'A dice derby with 30 wacky-powered racers.',
  },
  options: [
    {
      id: 'races',
      label: { fr: 'Nombre de courses', en: 'Number of races' },
      choices: [4, 3, 2, 1, 5].map(n => ({ id: String(n), label: { fr: `${n} course${n > 1 ? 's' : ''}`, en: `${n} race${n > 1 ? 's' : ''}` } })),
    },
    {
      id: 'track',
      label: { fr: 'Piste', en: 'Track' },
      choices: [
        { id: 'alternate', label: { fr: 'Alternée (simple puis spéciale)', en: 'Alternating (plain then special)' } },
        { id: 'simple', label: { fr: 'Simple (sans cases spéciales)', en: 'Plain (no special spaces)' } },
        { id: 'wild', label: { fr: 'Spéciale (cases piégées)', en: 'Special (trick spaces)' } },
      ],
    },
  ],
  rules: {
    fr: `<p><b>But :</b> marquer le plus de points sur l'ensemble des courses (1 à 5, choisi au lancement).</p>
      <p><b>Main :</b> chaque joueur reçoit au hasard autant de coureurs que de courses, plus un. Avant chaque course, chacun choisit en secret un coureur de sa main ; un coureur ne sert qu'une fois.</p>
      <p><b>À son tour</b>, on lance le dé et on avance d'autant (c'est le <i>déplacement principal</i>). L'arrivée est la case 30.</p>
      <p>La course s'arrête dès que <b>deux coureurs</b> ont franchi l'arrivée. À la course n°k, le 1er marque 2+k points et le 2e marque k points.</p>
      <p><b>Cases spéciales</b> (piste spéciale) : ⏩ avance de 2, ⏪ recule de 2, 🍌 glissade (passe son prochain tour), ⭐ +1 point.</p>
      <p><b>Dépasser</b> : commencer un déplacement derrière un coureur et le finir devant lui.</p>
      <p>Le joueur dont le coureur a fini le plus en arrière commence la course suivante.</p>`,
    en: `<p><b>Goal:</b> score the most points over all races (1 to 5, chosen at start).</p>
      <p><b>Hand:</b> each player is dealt as many random racers as there are races, plus one. Before each race, everyone secretly picks a racer from their hand; each racer runs only once.</p>
      <p><b>On your turn</b>, roll the die and move that many spaces (your <i>main move</i>). The finish is space 30.</p>
      <p>The race stops as soon as <b>two racers</b> cross the finish. In race #k, 1st scores 2+k points and 2nd scores k points.</p>
      <p><b>Special spaces</b> (special track): ⏩ move 2, ⏪ back 2, 🍌 slip (skip your next turn), ⭐ +1 point.</p>
      <p><b>Passing</b>: starting a move behind a racer and ending it ahead of them.</p>
      <p>The player whose racer finished furthest behind starts the next race.</p>`,
  },
  icon: `<svg viewBox="0 0 140 90"><rect y="30" width="140" height="30" fill="#8d6e63"/>
    <path d="M0 45h140" stroke="#fff" stroke-width="2" stroke-dasharray="8 6"/>
    <rect x="118" y="30" width="8" height="30" fill="#fff"/><rect x="118" y="30" width="4" height="5"/><rect x="122" y="35" width="4" height="5"/>
    <circle cx="40" cy="38" r="7" fill="#e53935"/><circle cx="70" cy="52" r="7" fill="#fdd835"/><circle cx="95" cy="40" r="7" fill="#43a047"/></svg>`,
};

const L = 30, MID = 15;
const TRACKS = { simple: {}, wild: { 4: 'boost', 9: 'trip', 12: 'star', 15: 'slide', 19: 'boost', 22: 'star', 25: 'trip', 27: 'slide' } };
const SPACE_ICON = { boost: '⏩', slide: '⏪', trip: '🍌', star: '⭐' };

// id -> [emoji, nom fr, nom en, pouvoir fr, pouvoir en]
const R = {
  rocket: ['🚀', 'Fusée', 'Rocket', 'Lance 2 dés et garde le meilleur. Sur un double, recule de 2 au lieu d’avancer.', 'Rolls 2 dice, keeps the best. On a double, moves back 2 instead.'],
  turtle: ['🐢', 'Tortue', 'Turtle', 'Avance de 3 au maximum, mais les cases spéciales ne lui font rien.', 'Moves 3 at most, but special spaces never affect it.'],
  mime: ['🎭', 'Mime', 'Mime', 'Ne lance pas : reprend le dernier résultat de dé de la course.', "Doesn't roll: copies the race's last die result."],
  sleeper: ['😴', 'Dormeur', 'Sleeper', 'Dort à son premier tour, puis +2 à chaque déplacement principal.', 'Sleeps on its first turn, then +2 to every main move.'],
  bulldozer: ['🚜', 'Bulldozer', 'Bulldozer', 'Ne recule jamais, ni par une case ni par un pouvoir.', 'Never moves backwards, from spaces or powers.'],
  kangaroo: ['🦘', 'Kangourou', 'Kangaroo', 'Sur un résultat pair, saute de 2 cases de plus.', 'On an even roll, jumps 2 extra spaces.'],
  clover: ['🍀', 'Trèfle', 'Clover', 'Sur un 6, relance et ajoute (encore et encore).', 'On a 6, rolls again and adds (again and again).'],
  chaser: ['🏃', 'Rattrapeur', 'Chaser', 'S’il commence son tour seul en dernière place, +3 à son déplacement.', 'If it starts its turn alone in last place, +3 to its move.'],
  blackcat: ['🐈‍⬛', 'Chat noir', 'Black Cat', 'Un coureur qui s’arrête juste derrière lui glisse.', 'A racer stopping right behind it slips.'],
  fan: ['📣', 'Supporter', 'Fan', 'Quand un autre coureur franchit l’arrivée, avance de 3.', 'When another racer crosses the finish, moves 3.'],
  pickpocket: ['🦝', 'Pickpocket', 'Pickpocket', 'S’il finit son déplacement principal sur la case d’un coureur, lui vole 1 point.', 'If its main move ends on a racer’s space, steals 1 point from them.'],
  steady: ['📏', 'Régulier', 'Steady', 'Les 1 et 2 comptent 3, les 5 et 6 comptent 4.', '1s and 2s count as 3, 5s and 6s count as 4.'],
  coin: ['🪙', 'Pile ou face', 'Coin Flip', 'Résultat impair : doublé. Pair : divisé par deux (arrondi au-dessus).', 'Odd roll: doubled. Even roll: halved (rounded up).'],
  sweeper: ['🧹', 'Balayeur', 'Sweeper', 'Efface la case spéciale où il s’arrête : plus d’effet pour personne.', 'Erases the special space it stops on: no effect for anyone.'],
  banker: ['💰', 'Banquier', 'Banker', '+1 point s’il dépasse au moins 2 coureurs en un déplacement principal.', '+1 point if it passes 2+ racers in one main move.'],
  bee: ['🐝', 'Abeille', 'Bee', 'Zigzague : +2 à ses tours impairs, −1 à ses tours pairs.', 'Zigzags: +2 on its odd turns, −1 on its even turns.'],
  tornado: ['🌪️', 'Tornade', 'Tornado', 'Au début de son tour, échange de place les deux coureurs les plus proches devant elle.', 'At the start of its turn, swaps the two nearest racers ahead of it.'],
  firecracker: ['🧨', 'Pétard', 'Firecracker', 'À son premier 6 de la course, les coureurs à 2 cases ou moins reculent de 2.', 'On its first 6 of the race, racers within 2 spaces move back 2.'],
  knight: ['🛡️', 'Chevalier', 'Knight', 'Ne glisse jamais.', 'Never slips.'],
  wolf: ['🐺', 'Loup', 'Wolf', 'Si un coureur est 1 à 3 cases devant lui au début de son tour, +2.', 'If a racer is 1–3 spaces ahead at the start of its turn, +2.'],
  clockmaker: ['🕰️', 'Horloger', 'Clockmaker', 'Un tour sur deux (ses tours pairs), son déplacement est doublé.', 'Every other turn (its even turns), its move is doubled.'],
  gambler: ['🎲', 'Flambeur', 'Gambler', 'Lance 2 dés et additionne ; à 9 ou plus, glisse après avoir bougé.', 'Rolls 2 dice and adds them; on 9+, slips after moving.'],
  snail: ['🐌', 'Escargot', 'Snail', 'Ne lance pas : avance de 2, +1 par coureur devant lui.', "Doesn't roll: moves 2, +1 per racer ahead of it."],
  mushroom: ['🍄', 'Champignon', 'Mushroom', 'Grandit : +0, puis +1, +2, +3 (maximum) à ses tours suivants.', 'Grows: +0, then +1, +2, +3 (max) on its next turns.'],
  elephant: ['🐘', 'Éléphant', 'Elephant', '+1 à chaque déplacement, mais les coureurs sur sa case d’arrivée avancent de 1.', '+1 to every move, but racers on its landing space move 1.'],
  surfer: ['🏄', 'Surfeur', 'Surfer', '⏩ le propulse de 5 ; ⏪ le fait reculer de 4.', '⏩ launches it 5; ⏪ sends it back 4.'],
  rabbit: ['🐇', 'Lapin', 'Rabbit', '+1 à chaque déplacement ; sur un 1, glisse.', '+1 to every move; on a 1, it slips.'],
  dragon: ['🐉', 'Dragon', 'Dragon', 'Au début de son tour, les coureurs sur sa case reculent de 3.', 'At the start of its turn, racers on its space move back 3.'],
  zen: ['🧘', 'Zen', 'Zen', 'Les pouvoirs des autres coureurs ne l’affectent jamais.', "Other racers' powers never affect it."],
  ufo: ['🛸', 'Ovni', 'UFO', 'Une fois par course, s’il commence son tour seul dernier, se téléporte case 15.', 'Once per race, if it starts its turn alone in last place, teleports to space 15.'],
};
export const RACERS = Object.fromEntries(Object.entries(R).map(([id, r]) => [id, r[0]]));

export const strings = {
  fr: {
    ...Object.fromEntries(Object.entries(R).flatMap(([id, r]) => [['r_' + id, r[1]], ['p_' + id, r[3]]])),
    raceN: 'Course {n}/{total}', waitingPicks: 'En attente des choix : {names}', picked: 'choisi ✔', roll: '🎲 Lancer le dé',
    points: 'Points', track_simple: 'Piste simple', track_wild: 'Piste spéciale', yourHand: 'Votre main',
    chooseTitle: 'Choisissez un coureur pour la course {n}', pickTurn: 'Choix des coureurs',
    notAvailable: 'Coureur indisponible', alreadyPicked: 'Déjà choisi',
    l_roll: '{who} fait 🎲 {n}', l_double: '{who} fait un double : recule !', l_mime: '{who} imite le {n}', l_trip: '{who} glisse ! 🍌',
    l_skip: '{who} passe son tour', l_sleep: '{who} dort encore 💤', l_star: '{who} gagne 1 point ⭐', l_finish: '{who} franchit l’arrivée ({n}e) ! 🏁',
    l_boost: '{who} accélère ⏩', l_slide: '{who} recule ⏪', l_cat: '{who} croise un chat noir 🐈‍⬛', l_end: 'Fin de la course {n}',
    l_fan: '{who} applaudit et avance 📣', l_steal: '{who} se fait voler 1 point 🦝', l_sweep: '{who} efface la case 🧹',
    l_bank: '{who} encaisse 1 point 💰', l_swap: '{who} est emporté par la tornade 🌪️', l_boom: '{who} est soufflé par le pétard 🧨',
    l_push: '{who} est bousculé 🐘', l_scare: '{who} fuit le dragon 🐉', l_ufo: '{who} se téléporte 🛸', l_bonus: '{who} : pouvoir +{n}',
    l_snail: '{who} avance de {n} 🐌', l_clover: '{who} relance ! 🍀',
  },
  en: {
    ...Object.fromEntries(Object.entries(R).flatMap(([id, r]) => [['r_' + id, r[2]], ['p_' + id, r[4]]])),
    raceN: 'Race {n}/{total}', waitingPicks: 'Waiting for: {names}', picked: 'picked ✔', roll: '🎲 Roll',
    points: 'Points', track_simple: 'Plain track', track_wild: 'Special track', yourHand: 'Your hand',
    chooseTitle: 'Pick a racer for race {n}', pickTurn: 'Racers are being picked',
    notAvailable: 'Racer not available', alreadyPicked: 'Already picked',
    l_roll: '{who} rolls 🎲 {n}', l_double: '{who} rolls a double: back!', l_mime: '{who} mimics the {n}', l_trip: '{who} slips! 🍌',
    l_skip: '{who} skips a turn', l_sleep: '{who} is still asleep 💤', l_star: '{who} gains 1 point ⭐', l_finish: '{who} crosses the finish (#{n})! 🏁',
    l_boost: '{who} speeds up ⏩', l_slide: '{who} slides back ⏪', l_cat: '{who} crosses a black cat 🐈‍⬛', l_end: 'Race {n} is over',
    l_fan: '{who} cheers and moves 📣', l_steal: '{who} gets 1 point stolen 🦝', l_sweep: '{who} erases the space 🧹',
    l_bank: '{who} cashes 1 point 💰', l_swap: '{who} is swept by the tornado 🌪️', l_boom: '{who} is blasted by the firecracker 🧨',
    l_push: '{who} gets shoved 🐘', l_scare: '{who} flees the dragon 🐉', l_ufo: '{who} teleports 🛸', l_bonus: '{who}: power +{n}',
    l_snail: '{who} moves {n} 🐌', l_clover: '{who} rolls again! 🍀',
  },
};

// ---------- Règles ----------

const d6 = () => 1 + Math.floor(Math.random() * 6);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const trackOf = s => (s.trackMode === 'alternate' ? (s.race % 2 ? 'wild' : 'simple') : s.trackMode);
const running = s => s.racers.flatMap((r, i) => (r.place == null ? [i] : []));
const log = (s, k, p, n) => s.log.push({ id: ++s.seq, k, p, n });
const others = (s, i) => running(s).filter(j => j !== i && s.racers[j].id !== 'zen'); // cibles des pouvoirs de i

export function setup(n, options = {}) {
  const trackMode = options.track ?? 'alternate';
  const races = Number(options.races ?? 4);
  if (!['alternate', 'simple', 'wild'].includes(trackMode) || !(races >= 1 && races <= 5)) throw new Error('badOption');
  // Distribue races+1 coureurs par joueur, sans doublon tant que la pioche suffit.
  let deck = shuffle(Object.keys(R));
  const hands = Array.from({ length: n }, () => {
    const hand = [];
    while (hand.length < races + 1) {
      if (!deck.length) deck = shuffle(Object.keys(R));
      const id = deck.pop();
      if (!hand.includes(id)) hand.push(id);
    }
    return hand;
  });
  return {
    phase: 'pick', race: 0, races, trackMode, turn: 0, starter: 0, winner: null, seq: 0,
    points: Array(n).fill(0), hands, used: Array.from({ length: n }, () => []), picks: Array(n).fill(null),
    racers: [], finished: [], lastRoll: null, cleared: [], log: [],
  };
}

export const waitingFor = s => (s.phase === 'pick' ? s.picks.flatMap((p, i) => (p ? [] : [i])) : [s.turn]);

function trip(s, i) {
  if (s.racers[i].id === 'knight') return;
  s.racers[i].tripped = true;
  log(s, 'l_trip', i);
}

// Déplace le coureur i de n cases (n < 0 : recule). `main` = déplacement principal.
function moveRacer(s, i, n, main = false, depth = 0) {
  const r = s.racers[i];
  if (r.place != null || n === 0 || depth > 4 || (n < 0 && r.id === 'bulldozer')) return;
  const from = r.pos, to = Math.max(0, from + n);
  if (main && r.id === 'banker' && running(s).filter(j => j !== i && s.racers[j].pos > from && s.racers[j].pos < to).length >= 2) {
    s.points[i]++;
    log(s, 'l_bank', i);
  }
  if (to >= L) {
    r.pos = L;
    r.place = s.finished.length;
    s.finished.push(i);
    s.points[i] += r.place === 0 ? 3 + s.race : 1 + s.race;
    log(s, 'l_finish', i, r.place + 1);
    for (const j of running(s)) if (s.racers[j].id === 'fan') { log(s, 'l_fan', j); moveRacer(s, j, 3, false, depth + 1); }
    return;
  }
  r.pos = to;
  land(s, i, main, depth);
}

function land(s, i, main, depth) {
  const r = s.racers[i];
  const here = others(s, i).filter(j => s.racers[j].pos === r.pos);
  if (main && r.id === 'pickpocket' && r.pos > 0 && here.length && s.points[here[0]] > 0) {
    s.points[here[0]]--; s.points[i]++;
    log(s, 'l_steal', here[0]);
  }
  if (r.id === 'elephant' && r.pos > 0) for (const j of here) { log(s, 'l_push', j); moveRacer(s, j, 1, false, depth + 1); }
  if (r.id !== 'zen' && running(s).some(j => j !== i && s.racers[j].id === 'blackcat' && s.racers[j].pos === r.pos + 1)) {
    log(s, 'l_cat', i);
    trip(s, i);
  }
  const key = `${s.race}:${r.pos}`;
  const space = r.id === 'turtle' || s.cleared.includes(key) ? null : TRACKS[trackOf(s)][r.pos];
  if (!space) return;
  if (r.id === 'sweeper') { s.cleared.push(key); return log(s, 'l_sweep', i); }
  if (space === 'boost') { log(s, 'l_boost', i); moveRacer(s, i, r.id === 'surfer' ? 5 : 2, false, depth + 1); }
  if (space === 'slide') { log(s, 'l_slide', i); moveRacer(s, i, r.id === 'surfer' ? -4 : -2, false, depth + 1); }
  if (space === 'trip') trip(s, i);
  if (space === 'star') { s.points[i]++; log(s, 'l_star', i); }
}

function startOfTurn(s, i) {
  const r = s.racers[i];
  const run = running(s), minPos = Math.min(...run.map(j => s.racers[j].pos));
  const aloneLast = run.length > 1 && r.pos === minPos && run.filter(j => s.racers[j].pos === minPos).length === 1;
  if (r.id === 'ufo' && aloneLast && !r.used && r.pos < MID) { r.used = true; r.pos = MID; log(s, 'l_ufo', i); }
  if (r.id === 'dragon' && r.pos > 0) for (const j of others(s, i).filter(j => s.racers[j].pos === r.pos)) { log(s, 'l_scare', j); moveRacer(s, j, -3); }
  if (r.id === 'tornado') {
    const ahead = others(s, i).filter(j => s.racers[j].pos > r.pos).sort((a, b) => s.racers[a].pos - s.racers[b].pos);
    if (ahead.length >= 2) {
      const [a, b] = ahead;
      [s.racers[a].pos, s.racers[b].pos] = [s.racers[b].pos, s.racers[a].pos];
      log(s, 'l_swap', a); log(s, 'l_swap', b);
    }
  }
  return aloneLast;
}

function takeTurn(s, i) {
  const r = s.racers[i];
  r.turns++;
  const aloneLast = startOfTurn(s, i);
  if (r.tripped) { r.tripped = false; return log(s, 'l_skip', i); }
  if (r.id === 'sleeper' && r.turns === 1) return log(s, 'l_sleep', i);

  if (r.id === 'snail') {
    // Les coureurs arrivés comptent aussi : sinon un +2 fixe peut boucler entre ⏪ et 🍌.
    const n = 2 + s.racers.filter(o => o.pos > r.pos).length;
    log(s, 'l_snail', i, n);
    return moveRacer(s, i, n, true);
  }
  let roll;
  if (r.id === 'mime' && s.lastRoll != null) { roll = s.lastRoll; log(s, 'l_mime', i, roll); }
  else if (r.id === 'rocket' || r.id === 'gambler') {
    const a = d6(), b = d6();
    roll = r.id === 'rocket' ? Math.max(a, b) : a + b;
    s.lastRoll = roll;
    if (r.id === 'rocket' && a === b) { log(s, 'l_double', i); return moveRacer(s, i, -2); }
    log(s, 'l_roll', i, roll);
  } else {
    roll = d6();
    log(s, 'l_roll', i, roll);
    if (r.id === 'clover') for (let x = roll; x === 6; roll += x) { x = d6(); log(s, 'l_clover', i, x); }
  }
  s.lastRoll = roll;

  if (r.id === 'firecracker' && roll === 6 && !r.used) {
    r.used = true;
    for (const j of others(s, i).filter(j => Math.abs(s.racers[j].pos - r.pos) <= 2)) { log(s, 'l_boom', j); moveRacer(s, j, -2); }
  }

  let amount = roll;
  if (r.id === 'turtle') amount = Math.min(roll, 3);
  if (r.id === 'steady') amount = roll <= 2 ? 3 : roll >= 5 ? 4 : roll;
  if (r.id === 'coin') amount = roll % 2 ? roll * 2 : Math.ceil(roll / 2);
  if (r.id === 'clockmaker' && r.turns % 2 === 0) amount *= 2;
  let bonus = 0;
  if (r.id === 'sleeper') bonus += 2;
  if (r.id === 'kangaroo' && roll % 2 === 0) bonus += 2;
  if (r.id === 'chaser' && aloneLast) bonus += 3;
  if (r.id === 'bee') bonus += r.turns % 2 ? 2 : -1;
  if (r.id === 'mushroom') bonus += Math.min(r.turns - 1, 3);
  if (r.id === 'elephant' || r.id === 'rabbit') bonus += 1;
  if (r.id === 'wolf' && running(s).some(j => j !== i && s.racers[j].pos - r.pos >= 1 && s.racers[j].pos - r.pos <= 3)) bonus += 2;
  if (bonus) log(s, 'l_bonus', i, bonus > 0 ? bonus : `(${bonus})`);
  moveRacer(s, i, Math.max(0, amount + bonus), true);
  if ((r.id === 'gambler' && roll >= 9) || (r.id === 'rabbit' && roll === 1)) trip(s, i);
}

function endRace(s) {
  log(s, 'l_end', null, s.race + 1);
  const run = running(s);
  // Le joueur le plus en arrière commence la course suivante.
  s.starter = run.length ? run.reduce((a, b) => (s.racers[b].pos < s.racers[a].pos ? b : a)) : s.finished.at(-1);
  s.race++;
  s.picks = s.picks.map(() => null);
  if (s.race < s.races) return (s.phase = 'pick');
  s.phase = 'done';
  const best = Math.max(...s.points);
  const top = s.points.flatMap((p, i) => (p === best ? [i] : []));
  s.winner = top.length === 1 ? top[0] : 'draw';
}

export function move(state, p, mv) {
  const s = structuredClone(state);
  s.log = [];
  if (s.phase === 'pick') {
    const id = mv?.pick;
    if (s.picks[p]) throw new Error('alreadyPicked');
    if (!s.hands[p].includes(id) || s.used[p].includes(id)) throw new Error('notAvailable');
    s.picks[p] = id;
    if (s.picks.every(Boolean)) {
      s.racers = s.picks.map(id => ({ id, pos: 0, tripped: false, place: null, turns: 0, used: false }));
      s.picks.forEach((id, i) => s.used[i].push(id));
      Object.assign(s, { finished: [], lastRoll: null, phase: 'race', turn: s.starter });
    }
  } else {
    if (p !== s.turn) throw new Error('notYourTurn');
    if (mv !== 'roll') throw new Error('badMove');
    takeTurn(s, p);
    // shortcut: filet de sécurité contre une boucle de pouvoirs imprévue ; la course s'arrête après 400 tours.
    s.turnsThisRace = (s.turnsThisRace ?? 0) + 1;
    if (s.finished.length >= 2 || s.turnsThisRace > 400) { s.turnsThisRace = 0; endRace(s); }
    else { let i = s.turn; do i = (i + 1) % s.racers.length; while (s.racers[i].place != null); s.turn = i; }
  }
  s.log = [...state.log, ...s.log].slice(-12);
  return s;
}

// On ne voit ni la main ni le choix des autres.
export const view = (s, p) => ({
  ...s,
  hands: s.hands.map((h, i) => (i === p ? h : h.map(() => 'hidden'))),
  picks: s.phase === 'pick' ? s.picks.map((x, i) => (i === p || !x ? x : 'hidden')) : s.picks,
});

export function bot(s, p) {
  if (s.phase !== 'pick') return 'roll';
  const free = s.hands[p].filter(id => !s.used[p].includes(id));
  return { pick: free[Math.floor(Math.random() * free.length)] };
}

export function status(s, { me, t, players }) {
  const name = i => players[i]?.name ?? '?';
  const head = t('raceN', { n: Math.min(s.race + 1, s.races), total: s.races });
  if (s.phase === 'pick') return `${head} — ${t('pickTurn')}`;
  return `${head} · ${t('track_' + trackOf(s))} — ` + (s.turn === me ? `<b>${t('yourTurn')}</b>` : t('turnOf', { name: name(s.turn) }));
}

// ---------- Affichage (navigateur uniquement) ----------

// Plateau en serpentin : 4 rangées de 8 cases.
const COLS = 8, GAP = 100, X0 = 60, Y0 = 60, ROWH = 110;
const spaceXY = pos => {
  const row = Math.floor(pos / COLS), col = pos % COLS;
  return [X0 + (row % 2 ? COLS - 1 - col : col) * GAP, Y0 + row * ROWH];
};
const OFFSETS = [[-14, -12], [14, -12], [-14, 12], [14, 12], [0, -24], [0, 24], [-28, 0], [28, 0], [-28, -24], [28, 24]];
const tokXY = (pos, slot) => { const [x, y] = spaceXY(pos); const [dx, dy] = OFFSETS[slot % OFFSETS.length]; return [x + dx, y + dy]; };

const CSS = `
  .cf-board { width:100%; height:auto; display:block; background:#7cb342; border-radius:16px; }
  .cf-tok { transition: transform .14s linear; }
  .cf-tok.hit circle { animation: cf-hit .6s ease-out 2; }
  @keyframes cf-hit { 50% { r:22; stroke-width:6; stroke:#fff; } }
  .cf-wrap { position:relative; }
  .cf-toasts { position:absolute; left:50%; top:10px; transform:translateX(-50%); display:flex; flex-direction:column; gap:6px; align-items:center; pointer-events:none; }
  .cf-toast { background:#000c; color:#fff; padding:6px 14px; border-radius:20px; font-weight:600; animation: cf-pop 1.6s ease-out forwards; white-space:nowrap; }
  @keyframes cf-pop { 0% { transform:scale(.5); opacity:0 } 12% { transform:scale(1.1); opacity:1 } 20% { transform:scale(1) } 80% { opacity:1 } 100% { opacity:0; transform:translateY(-10px) } }
  .cf-cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(180px,1fr)); gap:10px; }
  .cf-card { text-align:left; border-width:3px; }
  .cf-card .em { font-size:2.2rem; }
  .cf-racers { list-style:none; padding:0; }
  .cf-racers li { margin:4px 0; }
`;

let prev = { key: null, pos: [] }, lastSeq = 0;

export function render(s, el, { me, play, t, players, colors }) {
  const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
  const name = i => esc(players[i]?.name ?? '?');
  const dot = i => `<span style="color:${colors[i]}">●</span>`;
  const who = i => (i == null ? '' : s.racers[i] ? `${RACERS[s.racers[i].id]} ${name(i)}` : name(i));
  const scores = `<p>${t('points')} : ${s.points.map((pt, i) => `${dot(i)} ${name(i)} <b>${pt}</b>`).join(' · ')}</p>`;
  const logHtml = s.log.length ? `<ul class="note">${s.log.slice(-6).map(e => `<li>${t(e.k, { who: who(e.p), n: e.n })}</li>`).join('')}</ul>` : '';

  if (s.phase === 'pick') {
    const mine = s.picks[me];
    el.innerHTML = `<style>${CSS}</style>${scores}
      <p>${t('waitingPicks', { names: waitingFor(s).map(name).join(', ') })}</p>
      ${mine ? `<p>${RACERS[mine]} <b>${t('r_' + mine)}</b> — ${t('picked')}</p>` : `<h3>${t('chooseTitle', { n: s.race + 1 })}</h3>`}
      <div class="note">${t('yourHand')}</div>
      <div class="cf-cards">${s.hands[me].map(id => {
        const off = !!mine || s.used[me].includes(id);
        return `<button class="game cf-card" data-r="${id}" ${off ? 'disabled' : ''} style="border-color:${id === mine ? colors[me] : '#8884'}">
          <span class="em">${RACERS[id]}</span> <b>${t('r_' + id)}</b><br><small>${t('p_' + id)}</small></button>`;
      }).join('')}</div>${logHtml}`;
    el.querySelectorAll('[data-r]').forEach(b => (b.onclick = () => play({ pick: b.dataset.r })));
    return;
  }

  // Plateau SVG
  const track = TRACKS[trackOf(s)];
  const road = Array.from({ length: L + 1 }, (_, p) => spaceXY(p).join(',')).join(' ');
  const spaces = Array.from({ length: L + 1 }, (_, p) => {
    const [x, y] = spaceXY(p);
    const cleared = s.cleared.includes(`${s.race}:${p}`);
    const sp = cleared ? null : track[p];
    const fill = p === 0 ? '#fff59d' : p === L ? '#fff' : sp ? '#ffe0b2' : '#d7ccc8';
    const label = p === 0 ? '🚦' : p === L ? '🏁' : sp ? SPACE_ICON[sp] : p;
    return `<g><circle cx="${x}" cy="${y}" r="36" fill="${fill}" stroke="#5d4037" stroke-width="3"/>
      <text x="${x}" y="${y + (sp || !p || p === L ? 10 : 7)}" text-anchor="middle" font-size="${sp || !p || p === L ? 28 : 20}" fill="#5d4037" font-weight="700">${label}</text></g>`;
  }).join('');
  // Emplacement de chaque jeton dans sa case (plusieurs jetons sur une même case).
  const slots = s.racers.map((r, i) => s.racers.slice(0, i).filter(o => o.pos === r.pos).length);
  const tokens = s.racers.map((r, i) => `<g class="cf-tok" data-i="${i}" opacity="${r.place != null ? .85 : 1}">
      <circle r="17" fill="${colors[i]}" stroke="#000" stroke-width="2"/>
      <text y="7" text-anchor="middle" font-size="20">${RACERS[r.id]}</text>
      ${r.tripped ? '<text x="14" y="-12" font-size="14">🍌</text>' : ''}</g>`).join('');

  el.innerHTML = `<style>${CSS}</style>${scores}
    <div class="cf-wrap">
      <svg class="cf-board" viewBox="0 0 820 450" role="img" aria-label="board">
        <polyline points="${road}" fill="none" stroke="#a1887f" stroke-width="56" stroke-linejoin="round" stroke-linecap="round"/>
        ${spaces}${tokens}
      </svg>
      <div class="cf-toasts"></div>
    </div>
    <ul class="cf-racers">${s.racers.map((r, i) => `<li>${dot(i)} ${name(i)} — ${RACERS[r.id]} <b>${t('r_' + r.id)}</b> : <small>${t('p_' + r.id)}</small>
      ${r.tripped ? ' 🍌' : ''}${r.place != null ? ` 🏁 #${r.place + 1}` : ''}</li>`).join('')}</ul>
    ${s.turn === me && s.winner == null && s.phase === 'race' ? `<div class="row"><button class="primary" id="rroll">${t('roll')}</button></div>` : ''}
    ${logHtml}`;
  el.querySelector('#rroll')?.addEventListener('click', () => play('roll'));

  // Animation : chaque jeton part de son ancienne case et avance case par case.
  const key = `${s.race}`;
  const from = prev.key === key ? prev.pos : s.racers.map(() => 0);
  prev = { key, pos: s.racers.map(r => r.pos) };
  el.querySelectorAll('.cf-tok').forEach(g => {
    const i = +g.dataset.i, to = s.racers[i].pos;
    let at = from[i] ?? 0;
    const place = p => { const [x, y] = tokXY(p, slots[i]); g.style.transform = `translate(${x}px,${y}px)`; };
    place(at);
    const step = () => {
      if (at === to || !g.isConnected) return;
      at += Math.sign(to - at);
      place(at);
      setTimeout(step, 150);
    };
    setTimeout(step, 50);
  });

  // Effets des règles : bulle de texte + jeton concerné qui clignote.
  const fresh = s.log.filter(e => e.id > lastSeq);
  lastSeq = s.seq;
  const box = el.querySelector('.cf-toasts');
  fresh.slice(-4).forEach((e, k) => setTimeout(() => {
    if (!box.isConnected) return;
    const d = document.createElement('div');
    d.className = 'cf-toast';
    const plain = e.p == null ? '' : `${s.racers[e.p] ? RACERS[s.racers[e.p].id] + ' ' : ''}${players[e.p]?.name ?? '?'}`;
    d.textContent = t(e.k, { who: plain, n: e.n }); // textContent : pas d'injection HTML via les pseudos
    box.append(d);
    setTimeout(() => d.remove(), 1700);
    const tok = e.p != null && el.querySelector(`.cf-tok[data-i="${e.p}"]`);
    if (tok) { tok.classList.remove('hit'); void tok.getBBox(); tok.classList.add('hit'); }
  }, k * 450));
}

export const seat = (s, i) => `${s.racers[i] ? RACERS[s.racers[i].id] + ' ' : ''}${s.points[i]} pts`;

Object.assign(strings.fr, { h_pick: '{name} choisit son coureur en secret', h_roll: '{name} lance le dé' });
Object.assign(strings.en, { h_pick: '{name} secretly picks a racer', h_roll: '{name} rolls the die' });
// Les événements du journal (pouvoirs, cases…) sont publics ; le choix du coureur reste secret jusqu'au départ.
export function describe(b, p, mv, a) {
  if (mv?.pick) return { k: 'h_pick' };
  return [{ k: 'h_roll' }, ...a.log.filter(e => e.id > b.seq).map(e => ({ p: e.p, k: e.k, a: { n: e.n } }))];
}
export const center = s => (s.lastRoll ? `🎲 ${s.lastRoll}` : '🏁');
