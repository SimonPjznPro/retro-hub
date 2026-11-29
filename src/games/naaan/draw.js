import { W, H, GROUND, BUTTON_X, SPIKES_X, HAZ, age, zone } from './hazards.js';

// Dessin de Mr. Nope : ambiance néon, tapis roulant, bouton, mur à pics, dangers.
const HUD = 44;
export const C = { ink: '#0b0b12', fg: '#f4f4f8', belt: '#262a38', metal: '#4a4f60', red: '#ff3b4f', bug: '#ff9f1c', spark: '#7df9ff' };
export const hue = (level) => (190 + level * 55) % 360; // chaque niveau change de couleur

export function drawBackground(ctx, level) {
  const h = hue(level);
  const g = ctx.createLinearGradient(0, 0, 0, GROUND);
  g.addColorStop(0, `hsl(${h} 70% 22%)`);
  g.addColorStop(1, '#05050a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Rayons qui partent du bouton
  ctx.strokeStyle = `hsl(${h} 90% 60% / .12)`;
  ctx.lineWidth = 6;
  ctx.beginPath();
  for (let a = -1.4; a <= 0.2; a += 0.16) {
    ctx.moveTo(BUTTON_X, GROUND);
    ctx.lineTo(BUTTON_X + Math.cos(a) * 900, GROUND + Math.sin(a) * 900);
  }
  ctx.stroke();
}

export function drawBelt(ctx, offset) {
  ctx.fillStyle = C.belt;
  ctx.fillRect(0, GROUND, W, 26);
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, GROUND + 26, W, H - GROUND - 26);
  // Chevrons qui défilent vers les pics
  ctx.strokeStyle = '#5b6278';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = (offset % 32) - 32; x < W; x += 32) {
    ctx.moveTo(x, GROUND + 6);
    ctx.lineTo(x + 8, GROUND + 13);
    ctx.lineTo(x, GROUND + 20);
  }
  ctx.stroke();
}

export function drawButton(ctx, pressing, t) {
  ctx.fillStyle = C.metal;
  ctx.fillRect(BUTTON_X - 30, GROUND - 46, 44, 46);
  ctx.fillStyle = C.red;
  if (pressing) {
    ctx.shadowColor = C.spark;
    ctx.shadowBlur = 20;
  }
  ctx.beginPath();
  ctx.arc(BUTTON_X + 14 - (pressing ? 4 : 0), GROUND - 24, 11, -Math.PI / 2, Math.PI / 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  if (pressing) drawBolt(ctx, BUTTON_X - 8, GROUND - 46, BUTTON_X - 8, HUD + 4, t); // l'électricité monte vers la jauge
}

export function drawSpikes(ctx) {
  ctx.fillStyle = C.metal;
  ctx.fillRect(SPIKES_X, HUD, W - SPIKES_X, GROUND - HUD);
  ctx.fillStyle = '#e8e8ee';
  ctx.beginPath();
  for (let y = HUD + 6; y < GROUND; y += 22) {
    ctx.moveTo(SPIKES_X, y);
    ctx.lineTo(SPIKES_X - 16, y + 11);
    ctx.lineTo(SPIKES_X, y + 22);
  }
  ctx.fill();
}

// Éclair en zigzag entre deux points (change à chaque image).
function drawBolt(ctx, x0, y0, x1, y1, t) {
  ctx.strokeStyle = C.spark;
  ctx.lineWidth = 2.5;
  ctx.shadowColor = C.spark;
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < 8; i++) {
    const k = i / 8;
    ctx.lineTo(x0 + (x1 - x0) * k + Math.sin(t * 90 + i * 7) * 8, y0 + (y1 - y0) * k + Math.cos(t * 70 + i * 5) * 4);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

// Bestiole : corps ovale, ailes qui battent, pattes.
export function drawBug(ctx, x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgb(255 255 255 / .5)';
  const flap = Math.abs(Math.sin(t * 40)) * 8;
  ctx.beginPath();
  ctx.ellipse(-5, -8, 4, 6 + flap / 3, -0.6, 0, Math.PI * 2);
  ctx.ellipse(5, -8, 4, 6 + flap / 3, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (const k of [-4, 0, 4]) {
    ctx.moveTo(k, 2);
    ctx.lineTo(k * 2, 9);
  }
  ctx.stroke();
  ctx.fillStyle = C.bug;
  ctx.beginPath();
  ctx.ellipse(0, 0, 8, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.ink;
  ctx.fillRect(-7, -1, 14, 2);
  ctx.restore();
}

export function drawHazard(ctx, h, t) {
  const e = age(h), [a, b] = zone(h);
  const blink = Math.sin(t * 28) > 0;
  if (h.kind === 'bug') {
    if (h.t < 0) return;
    const p = Math.min(1, h.t / HAZ.bug.warn);
    // Ombre au sol qui grossit : indique où ça va tomber
    ctx.fillStyle = `rgb(255 59 79 / ${0.25 + p * 0.4})`;
    ctx.beginPath();
    ctx.ellipse(h.x, GROUND + 2, 6 + p * 16, 3 + p * 3, 0, 0, Math.PI * 2);
    ctx.fill();
    if (e < 0) drawBug(ctx, h.x, HUD + (GROUND - 12 - HUD) * p * p, t);
    else {
      // Écrabouillée : éclaboussure
      ctx.fillStyle = C.bug;
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI;
        ctx.beginPath();
        ctx.arc(h.x - Math.cos(ang) * (8 + e * 60), GROUND - 4 - Math.sin(ang) * (4 + e * 40), 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (e < 0) {
    if (!blink || h.t < 0) return; // t < 0 : pas encore annoncé
    ctx.fillStyle = 'rgb(255 210 63 / .35)';
    ctx.fillRect(a, h.kind === 'arc' ? GROUND - 70 : GROUND, b - a, h.kind === 'arc' ? 70 : 26);
  } else if (e < HAZ[h.kind].active) {
    ctx.fillStyle = 'rgb(125 249 255 / .25)';
    ctx.fillRect(a, GROUND - 60, b - a, 60);
    for (let x = a + 10; x < b; x += 28) drawBolt(ctx, x, GROUND, x + 6, GROUND - 60, t + x);
  }
}

export function drawHud(ctx, level, gauge) {
  ctx.fillStyle = 'rgb(0 0 0 / .45)';
  ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = C.fg;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`NIVEAU ${level + 1}`, 14, 29);
  // Jauge d'électricité
  const x = 150, w = 400;
  ctx.fillStyle = 'rgb(255 255 255 / .12)';
  ctx.fillRect(x, 15, w, 16);
  ctx.fillStyle = `hsl(${hue(level)} 100% 60%)`;
  ctx.fillRect(x, 15, w * Math.min(1, gauge), 16);
  ctx.strokeStyle = C.fg;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, 15, w, 16);
  ctx.fillStyle = '#ffd23f';
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText('⚡', x - 24, 30);
}
