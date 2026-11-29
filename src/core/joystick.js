// Joysticks virtuels flottants (multi-touch) : un doigt posé sur la moitié gauche de l'écran
// fait apparaître le stick gauche sous ce doigt, idem à droite. Chaque stick suit son propre
// doigt, indépendamment de l'autre.
//
// stick = { active, x, y (-1..1), ox, oy (centre, coordonnées du jeu) }
export const STICK_R = 46; // rayon de course du stick (unités du jeu)

export function createSticks(el, signal, toLocal, width) {
  const make = () => ({ id: null, active: false, x: 0, y: 0, ox: 0, oy: 0 });
  const sticks = { left: make(), right: make() };
  const opt = { signal };

  el.addEventListener('pointerdown', (e) => {
    const p = toLocal(e.clientX, e.clientY);
    const s = p.x < width / 2 ? sticks.left : sticks.right;
    if (s.id !== null) return;
    Object.assign(s, { id: e.pointerId, active: true, x: 0, y: 0, ox: p.x, oy: p.y });
  }, opt);

  el.addEventListener('pointermove', (e) => {
    for (const s of Object.values(sticks)) {
      if (s.id !== e.pointerId) continue;
      const p = toLocal(e.clientX, e.clientY);
      const dx = (p.x - s.ox) / STICK_R, dy = (p.y - s.oy) / STICK_R;
      const len = Math.max(1, Math.hypot(dx, dy)); // bloqué au bord du cercle
      s.x = dx / len;
      s.y = dy / len;
    }
  }, opt);

  const release = (e) => {
    for (const s of Object.values(sticks)) if (s.id === e.pointerId) Object.assign(s, make());
  };
  el.addEventListener('pointerup', release, opt);
  el.addEventListener('pointercancel', release, opt);
  return sticks;
}

// Dessin : socle + bouton. Inactif : fantôme à l'emplacement conseillé, avec une étiquette.
export function drawStick(ctx, s, ghostX, ghostY, label) {
  const ox = s.active ? s.ox : ghostX, oy = s.active ? s.oy : ghostY;
  ctx.save();
  ctx.globalAlpha = s.active ? 0.35 : 0.15;
  ctx.fillStyle = '#16161d';
  ctx.beginPath();
  ctx.arc(ox, oy, STICK_R, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = s.active ? 0.7 : 0.25;
  ctx.beginPath();
  ctx.arc(ox + s.x * STICK_R, oy + s.y * STICK_R, STICK_R * 0.45, 0, Math.PI * 2);
  ctx.fill();
  if (!s.active && label) {
    ctx.globalAlpha = 0.5;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, ox, oy + STICK_R + 16);
  }
  ctx.restore();
}
