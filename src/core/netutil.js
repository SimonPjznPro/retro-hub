// Outils réseau purs (sans WebRTC), testés dans tests/net.test.js.

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans I, O, 0, 1 : pas de confusion à l'oral

export const randomCode = (rand = Math.random) =>
  Array.from({ length: 4 }, () => ALPHABET[Math.floor(rand() * ALPHABET.length)]).join('');

// Code tapé par un humain -> code valide, ou null.
export function cleanCode(text) {
  const code = String(text).toUpperCase().replace(/\s/g, '');
  return code.length === 4 && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

// Interpolation côté client : à partir d'instantanés { time, ...valeurs } envoyés par l'hôte,
// renvoie la position d'un objet à `renderTime` (on affiche un peu dans le passé pour
// toujours avoir deux instantanés qui l'encadrent). get(snapshot) -> [x, y] ou undefined.
export function interpolate(snapshots, renderTime, get) {
  for (let i = snapshots.length - 1; i > 0; i--) {
    const a = snapshots[i - 1], b = snapshots[i];
    if (a.time <= renderTime && renderTime <= b.time) {
      const pa = get(a), pb = get(b);
      if (!pa || !pb) return pb ?? pa;
      const k = (renderTime - a.time) / (b.time - a.time || 1);
      return [pa[0] + (pb[0] - pa[0]) * k, pa[1] + (pb[1] - pa[1]) * k];
    }
  }
  const last = snapshots[snapshots.length - 1];
  return last && get(last); // trop vieux ou trop récent : dernier état connu
}
