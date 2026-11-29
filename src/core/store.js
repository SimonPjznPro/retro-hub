// Sauvegarde en localStorage. Tout est en try/catch : navigation privée,
// quota plein ou stockage désactivé ne doivent jamais faire planter un jeu.
const PREFIX = 'retrohub:';

export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw === null ? fallback : JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function save(key, value) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Tant pis : on joue sans sauvegarde.
  }
}

export const getBest = (gameId) => load(`best:${gameId}`, 0);

// Enregistre le score s'il bat le record.
export function submitScore(gameId, score) {
  const best = getBest(gameId);
  if (score <= best) return { best, isRecord: false };
  save(`best:${gameId}`, score);
  return { best: score, isRecord: true };
}

// Réglages globaux (son, vibration).
const DEFAULTS = { sound: true, vibration: true };
export const getSetting = (name) => load('settings', DEFAULTS)[name] ?? DEFAULTS[name];
export function setSetting(name, value) {
  save('settings', { ...load('settings', DEFAULTS), [name]: value });
}
