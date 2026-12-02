import { multi } from '../../games/brigade/index.js';

// Doodle Brigade dans le salon : un jeu « en direct » (live). Le salon ne fait que lancer la
// partie ; chacun l'affiche en plein écran (core/index.js) et c'est le jeu qui gère le réseau.
// Les fantômes du salon y deviennent des bots.
export const live = multi;

export const meta = {
  id: 'brigade',
  name: { fr: 'Doodle Brigade', en: 'Doodle Brigade' },
  minPlayers: 1,
  maxPlayers: 6,
  summary: { fr: 'Shooter en temps réel, bottes à réaction. Ajoute des fantômes pour jouer contre des bots.' },
  rules: {
    fr: `<p>Le premier à 10 éliminations gagne la manche.</p>
      <p><b>Téléphone</b> : stick gauche pour bouger (vers le haut : bottes à réaction), stick droit pour viser et tirer, boutons grenade et recharge.</p>
      <p><b>PC</b> : ZQSD ou flèches pour bouger, Espace pour les bottes, la souris pour viser, clic pour tirer, clic droit ou G pour une grenade, R pour recharger.</p>
      <p>Armes et trousses de soin à ramasser sur la carte. Ta tenue se choisit dans le menu de Doodle Brigade (« Personnaliser »).</p>`,
  },
  icon: `<svg viewBox="0 0 100 90"><rect width="100" height="90" fill="#f7f3e8"/>
    <path d="M0 70h100" stroke="#7bc47f" stroke-width="5"/>
    <g stroke="#1d1d27" stroke-width="5" stroke-linecap="round" fill="none">
      <path d="M45 58l-7 12M45 58l7 12M45 58V36M45 40l20-6"/></g>
    <circle cx="45" cy="27" r="8" fill="#1d1d27"/><rect x="56" y="29" width="22" height="6" fill="#1d1d27"/>
    <path d="M36 72l4 10 4-10M50 72l4 10 4-10" fill="#ff9f1c"/></svg>`,
};

export const setup = () => ({ live: true, turn: null, winner: null });
export const move = () => {
  throw new Error('badMove');
};
// Les fantômes sont joués par le jeu lui-même : jamais appelé par le salon (turn = null).
export const bot = () => null;
