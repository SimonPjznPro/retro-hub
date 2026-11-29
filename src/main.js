import './style.css';
import { renderHub } from './hub/hub.js';
import { openLobby } from './hub/lobby.js';
import { runGame } from './core/index.js';
import { unlockAudio } from './core/audio.js';
import { games } from './games.js';

const app = document.getElementById('app');
let current = null; // jeu ou salon en cours

// Routeur par hash. Le bouton retour d'Android ramène donc au hub.
//   #/               hub
//   #/jeu/<id>       jeu solo, ou salon (hôte) pour un jeu multi
//   #/rejoindre/<CODE>  rejoindre une partie (lien du QR code) ; sans code : formulaire
function route() {
  current?.quit();
  current = null;
  const back = () => (location.hash = '#/');
  const id = location.hash.match(/^#\/jeu\/(.+)$/)?.[1];
  const game = games.find((g) => g.id === id);
  const join = location.hash.match(/^#\/rejoindre(?:\/(\w*))?$/);
  app.replaceChildren();
  if (join) current = openLobby(app, { code: join[1] }, back);
  else if (game?.mode === 'multi') current = openLobby(app, { game }, back);
  else if (game) current = runGame(game, back);
  else renderHub(app);
}

// iOS : déverrouille / relance l'audio à chaque geste (capture : avant tout autre handler).
for (const type of ['pointerdown', 'touchend', 'keydown']) addEventListener(type, unlockAudio, true);

addEventListener('hashchange', route);
route();
