import './style.css';
import { renderHub } from './hub/hub.js';
import { runGame } from './core/index.js';
import { unlockAudio } from './core/audio.js';
import { games } from './games.js';

const app = document.getElementById('app');
let current = null; // jeu en cours

// Routeur par hash : #/ = hub, #/jeu/<id> = jeu. Le bouton retour d'Android ramène donc au hub.
function route() {
  current?.quit();
  current = null;
  const id = location.hash.match(/^#\/jeu\/(.+)$/)?.[1];
  const game = games.find((g) => g.id === id);
  if (game) {
    app.replaceChildren();
    current = runGame(game, () => (location.hash = '#/'));
  } else {
    renderHub(app);
  }
}

// iOS : déverrouille / relance l'audio à chaque geste (capture : avant tout autre handler).
for (const type of ['pointerdown', 'touchend', 'keydown']) addEventListener(type, unlockAudio, true);

addEventListener('hashchange', route);
route();
