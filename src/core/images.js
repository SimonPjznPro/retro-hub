// Chargement des textures d'un jeu.
// urls : { nom: url } (avec new URL('./img/x.png', import.meta.url).href, Vite les embarque).
// Renvoie { img: { nom: HTMLImageElement }, ready: promesse résolue quand tout est chargé }.
// Une image absente ou cassée ne bloque rien : ok(img) est faux et le jeu dessine sans.
export function loadImages(urls) {
  const img = {};
  if (typeof Image === 'undefined') return { img, ready: Promise.resolve() }; // tests sous Node
  const waits = Object.entries(urls).map(([k, url]) => {
    img[k] = new Image();
    img[k].src = url;
    return img[k].decode().catch(() => {});
  });
  return { img, ready: Promise.all(waits) };
}

export const ok = (im) => !!im && im.complete && im.naturalWidth > 0;

// Motif répété (texture raccordable) mis à l'échelle et calé sur (x, y).
export function pattern(ctx, im, scale, x = 0, y = 0) {
  const p = ctx.createPattern(im, 'repeat');
  p.setTransform(new DOMMatrix().translate(x, y).scale(scale));
  return p;
}
