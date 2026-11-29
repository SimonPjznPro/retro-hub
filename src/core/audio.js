import { getSetting } from './store.js';

// Petit synthé de bruitages en Web Audio, sans aucun fichier son.
let ctx = null;
let noiseBuf = null;

// iOS : l'AudioContext ne démarre que pendant un geste utilisateur.
// Appelé à chaque tap/touche (main.js) car iOS peut le suspendre après un appel ou une notif.
export function unlockAudio() {
  ctx ??= new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state !== 'running') ctx.resume();
}

// Une note : oscillateur avec glissando (freq -> to) et enveloppe qui décroît.
// at = délai en secondes (pour enchaîner des jingles).
function note({ freq = 440, to = freq, dur = 0.1, type = 'square', vol = 0.15, at = 0 }) {
  const t = ctx.currentTime + at;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  g.connect(ctx.destination);

  let src;
  if (type === 'noise') {
    // Bruit blanc (crash, explosion), généré une fois pour toutes.
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    src = ctx.createBufferSource();
    src.buffer = noiseBuf;
  } else {
    src = ctx.createOscillator();
    src.type = type;
    src.frequency.setValueAtTime(freq, t);
    src.frequency.exponentialRampToValueAtTime(to, t + dur);
  }
  src.connect(g);
  src.start(t);
  src.stop(t + dur);
}

// Bruitages prédéfinis : chacun est une liste de notes.
export const SOUNDS = {
  blip: [{ freq: 880, dur: 0.05 }],
  move: [{ freq: 320, to: 520, dur: 0.06, type: 'triangle', vol: 0.25 }],
  jump: [{ freq: 260, to: 820, dur: 0.15 }],
  hit: [{ type: 'noise', dur: 0.25, vol: 0.3 }, { freq: 180, to: 40, dur: 0.3, type: 'sawtooth' }],
  win: [
    { freq: 523, dur: 0.08 },
    { freq: 659, dur: 0.08, at: 0.08 },
    { freq: 784, dur: 0.2, at: 0.16 },
  ],
  lose: [
    { freq: 392, to: 370, dur: 0.15, type: 'triangle', vol: 0.25 },
    { freq: 330, to: 310, dur: 0.15, type: 'triangle', vol: 0.25, at: 0.15 },
    { freq: 262, to: 196, dur: 0.4, type: 'triangle', vol: 0.25, at: 0.3 },
  ],
};

// sfx('jump') ou sfx([{ freq: 300, dur: 0.1 }]) pour un son sur mesure.
export function sfx(sound) {
  if (!ctx || ctx.state !== 'running' || !getSetting('sound')) return;
  for (const n of typeof sound === 'string' ? SOUNDS[sound] : sound) note(n);
}

// Vibration : n'existe pas sur iOS, l'appel est alors simplement ignoré.
export function buzz(ms = 30) {
  if (getSetting('vibration')) navigator.vibrate?.(ms);
}
