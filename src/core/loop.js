// Boucle de jeu à pas fixe : la logique tourne toujours à 60 Hz,
// quel que soit l'écran (60, 90, 120 Hz), donc même difficulté partout.
export const STEP = 1000 / 60;

// Consomme le temps écoulé par pas fixes ; renvoie le reste accumulé.
// running() : permet de s'arrêter net si le jeu a appelé stop() pendant un update (game over).
export function consume(acc, dt, update, running = () => true) {
  acc += Math.min(dt, 250); // plafond : pas d'avalanche de mises à jour après une coupure
  while (acc >= STEP && running()) {
    update(STEP / 1000);
    acc -= STEP;
  }
  return acc;
}

export function createLoop() {
  let raf = 0, last = 0, acc = 0, update, render;

  function frame(now) {
    acc = consume(acc, now - last, update, () => raf !== 0);
    last = now;
    render(acc / STEP); // alpha (0..1) pour interpoler si besoin
    if (raf) raf = requestAnimationFrame(frame); // sinon stop() a été appelé pendant update
  }

  return {
    // update(dt en secondes), render(alpha). Sans argument : reprend avec les mêmes.
    start(u = update, r = render) {
      update = u;
      render = r;
      if (raf) return;
      last = performance.now();
      acc = 0;
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
    },
    // Redessine une image figée (ex. après un redimensionnement pendant la pause).
    renderOnce: () => render?.(0),
    get running() {
      return raf !== 0;
    },
  };
}
