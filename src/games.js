// Registre des jeux : ajouter un jeu = l'importer et l'ajouter à la liste.
//
// Un jeu exporte par défaut :
//   { id, title, mode: 'solo'|'multi', modeLabel? (nom du mode dans le menu du jeu), orientation: 'portrait'|'landscape'|'any',
//     size: { w, h } (résolution virtuelle), bg (couleur de fond), thumb(ctx, w, h),
//     ready? (promesse : textures chargées, la vignette est alors redessinée),
//     create(core) => { start, pause?, resume?, destroy? } }
// Le shell (core/index.js) arrête la boucle et coupe les listeners posés via core.on / core.signal :
// pause, resume et destroy ne servent que si le jeu a d'autres choses à arrêter (timers, sons longs…).
//
// shortcut: imports statiques (pas de code splitting) ; les jeux sont petits et tout est précaché
// de toute façon. Passer en import() dynamique si le bundle dépasse quelques centaines de Ko.
import coince from './games/coince/index.js';
import ouille from './games/ouille/index.js';
import naaan from './games/naaan/index.js';
import brigade, { multi as brigadeMulti } from './games/brigade/index.js';
import labo from './games/labo/index.js';
import reseau from './games/reseau/index.js';
import { games as party, loc } from './party/registry.js';

// Tous les jeux jouables (routes #/jeu/<id>), y compris les bacs à sable de test.
export const games = [coince, ouille, naaan, brigade, brigadeMulti, labo, reseau];

// Cartes du hub : une carte par jeu, ses modes dans son menu (#/menu/<id du 1er mode>).
// Les jeux de société du salon (party/games) ont aussi chacun leur carte : { party: id du jeu }.
// Doodle Brigade, jeu « en direct » du salon, garde la sienne (son mode En ligne y renvoie).
// Les jeux de test n'apparaissent qu'en développement (toujours joignables par #/jeu/labo).
export const hub = [
  [coince], [ouille], [naaan], [brigade, brigadeMulti],
  ...Object.values(party).filter((g) => !g.live).map(({ meta }) => [{
    id: `pz-${meta.id}`, title: loc(meta.name), mode: 'multi', party: meta.id, icon: meta.icon,
    players: meta.minPlayers === meta.maxPlayers ? `${meta.minPlayers} joueurs` : `${meta.minPlayers} à ${meta.maxPlayers} joueurs`,
  }]),
  ...(import.meta.env.DEV ? [[labo], [reseau]] : []),
];

// Catégories du hub (filtre et regroupement), par id de carte (1er mode) ; Plateau par défaut.
export const CATEGORIES = ['Arcade', 'Cartes', 'Plateau', 'Ambiance'];
const CATEGORY = {
  coince: 'Arcade', ouille: 'Arcade', naaan: 'Arcade', brigade: 'Arcade', labo: 'Arcade', reseau: 'Arcade',
  'pz-blackjack': 'Cartes', 'pz-encore': 'Cartes', 'pz-huit': 'Cartes', 'pz-memoryplus': 'Cartes',
  'pz-menteur': 'Cartes', 'pz-poker': 'Cartes', 'pz-president': 'Cartes',
  'pz-perudo': 'Ambiance', 'pz-quisuisje': 'Ambiance', 'pz-quiz': 'Ambiance', 'pz-dessin': 'Ambiance',
};
export const categoryOf = (id) => CATEGORY[id] ?? 'Plateau';

// Nombre de joueurs d'une carte [min, max] : 1 en solo, sinon celui du jeu du salon.
export function playersOf(modes) {
  const r = modes.map((m) => (m.party ? [party[m.party].meta.minPlayers, party[m.party].meta.maxPlayers] : [1, 1]));
  return [Math.min(...r.map((x) => x[0])), Math.max(...r.map((x) => x[1]))];
}
