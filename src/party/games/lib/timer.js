// Chrono des jeux à temps limité (quiz, dessin). Les jeux sont des fonctions pures, sans horloge :
// l'état porte une échéance (deadline, en ms, horloge de l'hôte) et sa durée (span). Chaque écran
// affiche le compte à rebours ([data-left] : secondes, [data-bar] : largeur en %), et l'écran de
// l'hôte (joueur 0) joue onExpire() une fois l'échéance passée, ce qui fait avancer la partie.
let timer = 0;

export function countdown(el, s, me, onExpire) {
  clearInterval(timer);
  let sent = false;
  const tick = () => {
    if (!el.isConnected) return clearInterval(timer);
    const left = Math.max(0, (s.deadline ?? 0) - Date.now());
    el.querySelectorAll('[data-left]').forEach((e) => (e.textContent = Math.ceil(left / 1000)));
    el.querySelectorAll('[data-bar]').forEach((e) => (e.style.width = `${(100 * left) / (s.span || 1)}%`));
    if (!left && me === 0 && !sent && s.winner == null && s.deadline) {
      sent = true;
      onExpire();
    }
  };
  tick();
  timer = setInterval(tick, 250);
}

export const expired = (s) => Date.now() >= (s.deadline ?? 0) - 500; // marge : l'horloge de l'hôte fait foi
