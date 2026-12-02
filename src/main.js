import './style.css';
import { renderHub, renderMenu } from './hub/hub.js';
import { openLobby } from './hub/lobby.js';
import { salon, onSalon, resume } from './party/salon.js';
import { mountPanel, openPanel } from './party/panel.js';
import { openBoard } from './party/board.js';
import { runGame } from './core/index.js';
import { unlockAudio } from './core/audio.js';
import { games, hub } from './games.js';

const app = document.getElementById('app');
let current = null; // page en cours (jeu, menu, table…), quittée à chaque changement de route

// Routeur par hash. Le bouton retour d'Android ramène donc au hub.
//   #/               hub
//   #/menu/<id>      menu d'un jeu (ses modes)
//   #/jeu/<id>       jeu solo (ou ancien salon d'un jeu multi : jeux de test)
//   #/table          partie en cours du salon (jeux de société)
//   #/salon/<CODE>   lien d'invitation (QR code) : entre dans le salon, panneau ouvert, puis hub
//                    (#/rejoindre/<CODE> : anciens liens, pareil ; sans code : ouvre le panneau)
// Le salon (party/salon.js) vit à côté du routeur : il reste ouvert d'une page à l'autre.
function route() {
  const invite = location.hash.match(/^#\/(?:salon|rejoindre)(?:\/(\w*))?$/);
  if (invite) {
    if (invite[1] && invite[1].toUpperCase() !== salon.room?.code) resume(invite[1].toUpperCase());
    openPanel();
    return location.replace('#/'); // relance route() sur le hub
  }
  current?.quit();
  current = null;
  const id = location.hash.match(/^#\/jeu\/(.+)$/)?.[1];
  const game = games.find((g) => g.id === id);
  const menu = hub.find((modes) => modes[0].id === location.hash.match(/^#\/menu\/(.+)$/)?.[1]);
  // En quittant un jeu, on revient à son menu (s'il en a un), sinon au hub.
  const entry = game && hub.find((modes) => modes.includes(game));
  const back = () => (location.hash = entry ? `#/menu/${entry[0].id}` : '#/');
  app.replaceChildren();
  scrollTo(0, 0);
  if (location.hash === '#/table') current = openBoard(app);
  else if (game?.mode === 'multi') current = openLobby(app, { game }, back);
  else if (game) current = runGame(game, back);
  else if (menu) current = renderMenu(app, menu);
  else renderHub(app);
}

// Une partie démarre dans le salon : tout le monde va à la table (jeu de société) ;
// un jeu plein écran (Doodle Brigade) se lance tout seul par-dessus, on quitte alors un jeu solo.
let playing = null;
onSalon(({ room }) => {
  const now = room?.state ? `${room.gameId}` : null;
  if (now && now !== playing) {
    if (!room.state.live) location.hash = '#/table';
    else if (location.hash.startsWith('#/jeu/')) location.hash = '#/';
  }
  playing = now;
});

// iOS : déverrouille / relance l'audio à chaque geste (capture : avant tout autre handler).
for (const type of ['pointerdown', 'touchend', 'keydown']) addEventListener(type, unlockAudio, true);

addEventListener('hashchange', route);
mountPanel();
if (!/^#\/(salon|rejoindre)\/\w/.test(location.hash)) resume(); // page rechargée : on reprend son salon
route();
