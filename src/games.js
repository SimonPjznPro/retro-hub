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
import salon from './party/index.js';

// Tous les jeux jouables (routes #/jeu/<id>), y compris les bacs à sable de test.
export const games = [coince, ouille, naaan, brigade, brigadeMulti, labo, reseau];

// Cartes du hub : une carte par jeu, ses modes dans son menu (#/menu/<id du 1er mode>).
// Une entrée avec href (le salon de jeux de société) ouvre directement ce lien.
// Les jeux de test n'apparaissent qu'en développement (toujours joignables par #/jeu/labo).
export const hub = [
  [coince], [ouille], [naaan], [brigade, brigadeMulti], [salon],
  ...(import.meta.env.DEV ? [[labo], [reseau]] : []),
];
