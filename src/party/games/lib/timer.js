// Chrono des jeux à temps limité (quiz, dessin). Les jeux sont des fonctions pures, sans horloge :
// l'état porte une échéance (deadline, en ms, horloge de l'hôte) et sa durée (span). Chaque écran
// affiche le compte à rebours ([data-left] : secondes, [data-bar] : largeur en %), et l'écran de
// l'hôte (joueur 0) joue onExpire() une fois l'échéance passée, ce qui fait avancer la partie.
let timer = 0, firedFor = null;

// onExpire n'est envoyé qu'une fois par échéance, et jamais pendant l'affichage lui-même (setTimeout) :
// sinon le coup, en rafraîchissant l'écran, relancerait le chrono qui le renverrait en boucle.
export function countdown(el, s, me, onExpire) {
  clearInterval(timer);
  const tick = () => {
    if (!el.isConnected) return clearInterval(timer);
    const left = Math.max(0, (s.deadline ?? 0) - Date.now());
    el.querySelectorAll('[data-left]').forEach((e) => (e.textContent = Math.ceil(left / 1000)));
    el.querySelectorAll('[data-bar]').forEach((e) => (e.style.width = `${(100 * left) / (s.span || 1)}%`));
    if (!left && me === 0 && firedFor !== s.deadline && s.winner == null && s.deadline) {
      firedFor = s.deadline;
      setTimeout(onExpire);
    }
  };
  tick();
  timer = setInterval(tick, 250);
}

export const expired = (s) => Date.now() >= (s.deadline ?? 0) - 500; // marge : l'horloge de l'hôte fait foi
