// Entrées unifiées : tactile/souris (Pointer Events) et clavier produisent les mêmes actions.
// Actions : left, right, up, down (swipe ou flèches/WASD), press, release, tap.

const SWIPE_MIN = 24; // px écran : assez petit pour être réactif, assez grand pour ignorer un tap
const TAP_MAX_MS = 250;
const KEYS = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function swipeDir(dx, dy, min = SWIPE_MIN) {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < min) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

// el : zone tactile. signal : coupe tous les listeners quand la partie est détruite.
// toLocal(clientX, clientY) : convertit un point écran en coordonnées du jeu (pour press).
export function createInput(el, signal, toLocal = (x, y) => ({ x, y })) {
  const bus = new EventTarget();
  const input = {
    enabled: true, // mis à false par le shell pendant la pause / le game over
    held: false, // doigt posé ou Espace enfoncé
    // fn reçoit le détail de l'action : { x, y } pour un press tactile, sinon undefined.
    on: (type, fn) => bus.addEventListener(type, (e) => fn(e.detail), { signal }),
  };
  const emit = (type, detail) => input.enabled && bus.dispatchEvent(new CustomEvent(type, { detail }));
  const opt = { signal };

  // Un seul doigt suivi (les joysticks multi-touch viendront avec Doodle Brigade).
  let id = null, ox = 0, oy = 0, t0 = 0, swiped = false;

  el.addEventListener('pointerdown', (e) => {
    if (id !== null) return;
    id = e.pointerId;
    ox = e.clientX;
    oy = e.clientY;
    t0 = e.timeStamp;
    swiped = false;
    el.setPointerCapture(id);
    input.held = true;
    emit('press', toLocal(e.clientX, e.clientY));
  }, opt);

  // Le swipe part pendant le mouvement, sans attendre le relâchement.
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== id) return;
    const dir = swipeDir(e.clientX - ox, e.clientY - oy);
    if (!dir) return;
    swiped = true;
    ox = e.clientX; // réarme : on peut enchaîner plusieurs swipes sans lever le doigt
    oy = e.clientY;
    emit(dir);
  }, opt);

  const end = (e) => {
    if (e.pointerId !== id) return;
    id = null;
    input.held = false;
    emit('release');
    if (e.type === 'pointerup' && !swiped && e.timeStamp - t0 < TAP_MAX_MS) emit('tap');
  };
  el.addEventListener('pointerup', end, opt);
  el.addEventListener('pointercancel', end, opt);

  addEventListener('keydown', (e) => {
    if (!input.enabled || e.repeat) return;
    const dir = KEYS[e.code];
    if (dir) emit(dir);
    else if (e.code === 'Space' || e.code === 'Enter') {
      input.held = true;
      emit('press');
      emit('tap');
    } else return;
    e.preventDefault();
  }, opt);

  addEventListener('keyup', (e) => {
    if (e.code !== 'Space' && e.code !== 'Enter') return;
    input.held = false;
    emit('release');
  }, opt);

  return input;
}
