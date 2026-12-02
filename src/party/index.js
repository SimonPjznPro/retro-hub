// Carte du hub pour le salon de jeux de société : pas un jeu canvas, elle ouvre #/salon.
export default {
  id: 'salon',
  title: 'Jeux de société',
  mode: 'multi',
  href: '#/salon',

  // Vignette : un morpion et quelques jetons de 4 en ligne.
  thumb(ctx, w) {
    const k = w / 100;
    ctx.save();
    ctx.scale(k, k);
    ctx.fillStyle = '#1b5e20';
    ctx.fillRect(0, 0, 100, 100);
    ctx.strokeStyle = '#f4f4f8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (const v of [30, 50]) (ctx.moveTo(v, 12), ctx.lineTo(v, 68), ctx.moveTo(12, v - 2), ctx.lineTo(68, v - 2));
    ctx.moveTo(15, 15), ctx.lineTo(25, 25), ctx.moveTo(25, 15), ctx.lineTo(15, 25);
    ctx.moveTo(55, 33), ctx.lineTo(65, 43), ctx.moveTo(65, 33), ctx.lineTo(55, 43);
    ctx.stroke();
    ctx.strokeStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(40, 58, 6, 0, Math.PI * 2);
    ctx.stroke();
    [['#e53935', 66, 84], ['#fdd835', 80, 84], ['#e53935', 80, 70], ['#fdd835', 52, 84]].forEach(([c, x, y]) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  },
};
