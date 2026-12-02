// Outils partagés des jeux à 52 cartes (pas un jeu : le serveur ne charge que games/*.js).
// Une carte = rang + couleur, ex. 'QH' (dame de cœur), 'TS' (10 de pique). 0 = carte cachée (dos).
export const SUITS = 'SHDC';
export const SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };

export const deck52 = () => [...SUITS].flatMap(s => [...'23456789TJQKA'].map(r => r + s));

export const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

export const esc = x => String(x).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

// À fusionner dans les strings du jeu.
export const CARD_STRINGS = {
  fr: { faces: 'VDR', S: 'Pique', H: 'Cœur', D: 'Carreau', C: 'Trèfle' },
  en: { faces: 'JQK', S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' },
};

export const label = (r, t) => (r === 'T' ? '10' : 'JQK'.includes(r) ? t('faces')['JQK'.indexOf(r)] : r);

export function card(c, t, cls = '', bg = '') { // bg : décor HTML optionnel derrière la valeur
  if (!c) return `<span class="pc back ${cls}"></span>`;
  return `<span class="pc ${'HD'.includes(c[1]) ? 'red' : ''} ${cls}">${bg}<b>${label(c[0], t)}</b><i>${SYM[c[1]]}</i></span>`;
}

export const CARD_CSS = `
  .pc { position:relative; overflow:hidden; display:inline-flex; flex-direction:column; align-items:center; justify-content:center; width:46px; height:66px; border-radius:7px;
    background:#fff; color:#222; border:1px solid #0004; box-shadow:0 2px 4px #0003; font-family:Georgia,serif; line-height:1; flex:none; }
  .pc b { font-size:1.15rem; position:relative; } .pc i { font-style:normal; font-size:1.5rem; position:relative; }
  .pc.red { color:#d32f2f; }
  .pc.back { background:repeating-linear-gradient(45deg,#3949ab 0 6px,#5c6bc0 6px 12px); border:3px solid #fff; }
  .pc.small { width:30px; height:44px; } .pc.small b { font-size:.8rem; } .pc.small i { font-size:1rem; }
  .pc.big { width:70px; height:100px; } .pc.big b { font-size:1.6rem; } .pc.big i { font-size:2.4rem; }
  .pc.new { animation:pc-in .4s ease-out backwards; }
  @keyframes pc-in { 0% { transform:translateY(-24px) rotate(-8deg); opacity:0 } 100% { transform:none; opacity:1 } }
  .pc-hand { display:flex; flex-wrap:wrap; gap:4px; }
  .pc-hand button { padding:0; border:none; background:none; border-radius:8px; transition:transform .12s; }
  .pc-hand button.sel { transform:translateY(-12px); }
  .pc-hand button.sel .pc { outline:3px solid var(--accent); }
  .pc-hand button:disabled { opacity:.45; cursor:default; }
  .pc-stack { display:flex; } .pc-stack .pc + .pc { margin-left:-30px; }
`;
