import './style.css';
import { renderHub, renderMenu } from './hub/hub.js';
import { openLobby } from './hub/lobby.js';
import { openParty } from './party/party.js';
import { runGame } from './core/index.js';
import { unlockAudio } from './core/audio.js';
import { games, hub } from './games.js';

const app = document.getElementById('app');
let current = null; // jeu ou salon en cours

// Routeur par hash. Le bouton retour d'Android ramène donc au hub.
//   #/               hub
//   #/menu/<id>      menu d'un jeu (ses modes)
//   #/jeu/<id>       jeu solo, ou salon (hôte) pour un jeu multi
//   #/rejoindre/<CODE>  rejoindre une partie (lien du QR code) ; sans code : formulaire
//   #/salon/<CODE>   salon de jeux de société (sans code : créer / rejoindre)
function route() {
  current?.quit();
  current = null;
  const id = location.hash.match(/^#\/jeu\/(.+)$/)?.[1];
  const game = games.find((g) => g.id === id);
  const menu = hub.find((modes) => modes[0].id === location.hash.match(/^#\/menu\/(.+)$/)?.[1]);
  // En quittant un jeu, on revient à son menu (s'il en a un), sinon au hub.
  const entry = game && hub.find((modes) => modes.includes(game));
  const back = () => (location.hash = entry ? `#/menu/${entry[0].id}` : '#/');
  const join = location.hash.match(/^#\/rejoindre(?:\/(\w*))?$/);
  const salon = location.hash.match(/^#\/salon(?:\/(\w*))?$/);
  app.replaceChildren();
  if (salon) current = openParty(app, salon[1], () => (location.hash = '#/'));
  else if (join) current = openLobby(app, { code: join[1] }, back);
  else if (game?.mode === 'multi') current = openLobby(app, { game }, back);
  else if (game) current = runGame(game, back);
  else if (menu) renderMenu(app, menu);
  else renderHub(app);
}

// iOS : déverrouille / relance l'audio à chaque geste (capture : avant tout autre handler).
for (const type of ['pointerdown', 'touchend', 'keydown']) addEventListener(type, unlockAudio, true);

addEventListener('hashchange', route);
route();
