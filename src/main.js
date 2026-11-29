import './style.css';
import { renderHub } from './hub/hub.js';

const app = document.getElementById('app');

// Routeur par hash : #/ = hub, #/jeu/<id> = jeu (branché à l'étape 3).
function route() {
  renderHub(app);
}

addEventListener('hashchange', route);
route();
