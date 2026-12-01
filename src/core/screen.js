// Canvas responsive : chaque jeu dessine dans une résolution virtuelle fixe (size.w x size.h),
// mise à l'échelle pour tenir dans le conteneur (bandes sur les côtés si besoin), nette en haute densité.
export function fitCanvas(canvas, size, signal, onResize) {
  const ctx = canvas.getContext('2d');
  const ro = new ResizeObserver(([entry]) => {
    const { width, height } = entry.contentRect; // hors padding = hors safe areas
    const scale = Math.min(width / size.w, height / size.h);
    const k = scale * (devicePixelRatio || 1);
    canvas.style.width = `${size.w * scale}px`;
    canvas.style.height = `${size.h * scale}px`;
    canvas.width = Math.round(size.w * k); // réassigner width efface le canvas et sa transformation
    canvas.height = Math.round(size.h * k);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    onResize?.();
  });
  ro.observe(canvas.parentElement);
  signal.addEventListener('abort', () => ro.disconnect());
  return ctx;
}

// Écran tactile (téléphone, tablette) : sur PC on ne demande jamais de tourner l'écran.
export const isTouch = () => matchMedia('(pointer: coarse)').matches;

export function orientationOk(wanted) {
  if (wanted === 'any' || !isTouch()) return true;
  return matchMedia('(orientation: portrait)').matches === (wanted === 'portrait');
}
