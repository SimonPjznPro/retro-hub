// Jeux du salon (un fichier de games/ = un jeu, contrat dans games/tictactoe.js) et petits outils
// d'affichage partagés par le panneau, la table et le hub.
export const games = Object.fromEntries(Object.values(import.meta.glob('./games/*.js', { eager: true })).map((g) => [g.meta.id, g]));

export const loc = (v) => (v && typeof v === 'object' ? (v.fr ?? v.en) : v);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
export const fill = (s, params = {}) => s.replace(/\{(\w+)\}/g, (_, k) => params[k] ?? '');

// Une couleur par place dans le salon, passée aux jeux (jetons, dés...).
export const COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00acc1', '#d81b60', '#6d4c41', '#7cb342', '#3949ab', '#757575'];

const STRINGS = {
  roomCode: 'Code du salon', copyLink: "Copier le lien d'invitation", copied: 'Lien copié ✔', leave: 'Quitter le salon', players: 'Joueurs',
  you: 'toi', start: 'Lancer', nPlayers: '{n} joueurs',
  history: 'Historique', h_start: '🎬 Début de la partie', h_move: '{name} a joué', backLobby: 'Arrêter la partie', draw: 'Match nul !', wins: '🏆 {name} gagne !', yourTurn: 'À toi de jouer',
  turnOf: 'Tour de {name}', rules: 'Règles', rulesBgg: 'Règles complètes sur BoardGameGeek', close: 'Fermer',
  addGhost: '+ Fantôme (bot)', ghost: 'Fantôme', kick: 'Retirer', noBotSupport: 'Ce jeu ne gère pas encore les fantômes',
  connecting: 'Connexion au salon {code}…', creating: 'Création du salon…', reconnecting: "Connexion à l'hôte perdue, nouvelle tentative…",
  kicked: "L'hôte t'a retiré du salon.", badCode: 'Code invalide (4 caractères)', liveOn: 'Partie en cours', liveBack: 'Revenir dans la partie',
  notFound: 'Introuvable', unknownPlayer: 'Joueur inconnu', alreadyStarted: 'Partie déjà commencée', roomFull: 'Salon plein',
  hostOnly: "Seul l'hôte peut faire ça", unknownGame: 'Jeu inconnu', playerCount: 'Ce jeu se joue de {min} à {max} joueurs',
  noGame: 'Aucune partie en cours', gameOver: 'Partie terminée', notYourTurn: "Ce n'est pas ton tour",
  badOption: 'Option invalide', badMove: 'Coup invalide', invalidCell: 'Case invalide', invalidColumn: 'Colonne invalide', columnFull: 'Colonne pleine',
};
export const t = (key, params) => fill(STRINGS[key] ?? key, params);

// Fenêtre des règles d'un jeu (une seule pour toute l'appli).
export function showRules(meta) {
  let dlg = document.querySelector('.rules-dlg');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.className = 'rules-dlg party';
    dlg.innerHTML = `<h2></h2><div class="rules-body"></div>
      <p><a class="rules-link" target="_blank" rel="noopener">${t('rulesBgg')}</a></p>
      <form method="dialog"><button class="primary">${t('close')}</button></form>`;
    document.body.append(dlg);
  }
  dlg.querySelector('h2').textContent = loc(meta.name);
  dlg.querySelector('.rules-body').innerHTML = loc(meta.rules); // HTML de confiance : vient des fichiers games/
  dlg.querySelector('.rules-link').href = `https://boardgamegeek.com/boardgame/${meta.bgg}`;
  dlg.querySelector('.rules-link').hidden = !meta.bgg;
  dlg.showModal();
}
