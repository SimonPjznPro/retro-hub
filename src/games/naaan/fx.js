// Particules de Mr. Nope : étincelles (additives), jus de bestiole, sang, fumée.
// Purement visuel. sparks/goo/... ajoutent des particules ; update(dt) ; draw(ctx).
export function createFx() {
  let parts = [];
  // a : angle moyen, spread : dispersion, speed : vitesse max, g : gravité (px/s²).
  const emit = (x, y, n, { color, a = -Math.PI / 2, spread = Math.PI, speed = 200, life = 0.5, size = 2, g = 600, glow = false, drag = 0, floor = Infinity }) => {
    for (let i = 0; i < n; i++) {
      const an = a + (Math.random() - 0.5) * spread, v = speed * (0.3 + Math.random() * 0.7);
      parts.push({ x, y, vx: Math.cos(an) * v, vy: Math.sin(an) * v, life: life * (0.6 + Math.random() * 0.4), max: life, size, color, g, glow, drag, floor });
    }
  };
  return {
    emit,
    update(dt) {
      for (const p of parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += p.g * dt;
        if (p.drag) (p.vx *= 1 - p.drag * dt), (p.vy *= 1 - p.drag * dt);
        if (p.y > p.floor) (p.y = p.floor), (p.vy *= -0.3), (p.vx *= 0.6); // rebondit sur le tapis
        p.life -= dt;
      }
      parts = parts.filter((p) => p.life > 0);
    },
    draw(ctx) {
      for (const p of parts) {
        const k = p.life / p.max;
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.globalCompositeOperation = p.glow ? 'lighter' : 'source-over';
        ctx.strokeStyle = ctx.fillStyle = p.color;
        if (p.glow) {
          // Étincelle : petit trait dans le sens du mouvement
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - p.vx * 0.025, p.y - p.vy * 0.025);
          ctx.stroke();
        } else {
          const r = p.size * (p.g < 0 ? 2 - k : 1); // la fumée (g < 0) gonfle en montant
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    },
    clear: () => (parts = []),
  };
}
