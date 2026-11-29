// Texte qui "pop" : grossit d'un coup puis s'efface ("OUF !", "OUILLE !").
// pop = { text, color, t0 } ; now = temps courant du jeu (s) ; (x, y) = centre.
export function drawPop(ctx, pop, now, x, y, size = 64, ink = '#16161d') {
  const age = now - pop.t0;
  if (age > 0.9) return;
  const s = age < 0.12 ? 0.4 + (age / 0.12) * 0.9 : 1.3 - Math.min(0.3, (age - 0.12) * 2);
  ctx.save();
  ctx.globalAlpha = Math.min(1, (0.9 - age) * 5);
  ctx.translate(x, y);
  ctx.rotate(-0.08);
  ctx.scale(s, s);
  ctx.font = `900 ${size}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size / 6;
  ctx.strokeStyle = ink;
  ctx.strokeText(pop.text, 0, 0);
  ctx.fillStyle = pop.color;
  ctx.fillText(pop.text, 0, 0);
  ctx.restore();
}
