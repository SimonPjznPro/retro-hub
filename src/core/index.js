import './core.css';
import { createLoop } from './loop.js';
import { createInput } from './input.js';
import { sfx, buzz } from './audio.js';
import { load, save, submitScore } from './store.js';
import { fitCanvas, orientationOk } from './screen.js';
import { createOverlay } from './overlay.js';

// Lance un jeu en plein écran et gère tout son cycle de vie :
// pause (bouton, Échap, appli en arrière-plan, mauvaise orientation), game over, rejouer, quitter.
// Renvoie { quit } ; onQuit est appelé quand le joueur demande à revenir au hub.
export function runGame(game, onQuit) {
  const session = new AbortController(); // listeners qui vivent tant que le jeu est ouvert
  const sig = { signal: session.signal };

  const root = document.createElement('div');
  root.className = 'game';
  root.style.background = game.bg ?? 'var(--bg)';
  root.innerHTML = '<div class="stage"><canvas></canvas></div>';
  document.body.append(root);
  document.body.classList.add('playing');
  const stage = root.firstChild;
  const canvas = stage.firstChild;
  root.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false, ...sig }); // iOS : pas de scroll/rebond

  const overlay = createOverlay(root);
  const loop = createLoop();
  const ctx = fitCanvas(canvas, game.size, session.signal, () => loop.running || loop.renderOnce());

  // Point écran -> coordonnées virtuelles du jeu.
  const toLocal = (cx, cy) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((cx - r.left) * game.size.w) / r.width, y: ((cy - r.top) * game.size.h) / r.height };
  };

  let run, core, inst; // run : listeners de la partie en cours, coupés à chaque "rejouer"
  let menu = null; // ré-affiche le panneau courant (après une rotation d'écran)

  function boot() {
    run = new AbortController();
    const input = createInput(stage, run.signal, toLocal);
    core = {
      canvas, ctx, size: game.size, loop, input,
      signal: run.signal, // pour les listeners que le jeu pose lui-même
      on: input.on, // core.on('left', fn)
      sfx, buzz, load, save,
      gameOver,
    };
    inst = game.create(core);
    inst.start();
  }

  function teardown() {
    loop.stop();
    inst?.destroy?.();
    run.abort();
  }

  function restart() {
    menu = null;
    overlay.hide();
    teardown();
    boot();
  }

  function showPause() {
    menu = showPause;
    overlay.show('Pause', '', [['Reprendre', resume], ['Rejouer', restart], ['Menu', onQuit]]);
  }

  function pause() {
    if (!loop.running) return; // déjà en pause ou partie finie
    loop.stop();
    core.input.enabled = false;
    inst.pause?.();
    showPause();
  }

  function resume() {
    menu = null;
    overlay.hide();
    core.input.enabled = true;
    inst.resume?.();
    loop.start();
  }

  // Appelé par le jeu quand le joueur a perdu (après son animation de mort).
  function gameOver(score) {
    loop.stop();
    core.input.enabled = false;
    const { best, isRecord } = submitScore(game.id, score);
    menu = () => overlay.show(isRecord ? 'Record !' : 'Perdu !', `Score : ${score} · Record : ${best}`,
      [['Rejouer', restart], ['Menu', onQuit]], 400);
    menu();
  }

  function checkOrientation() {
    if (orientationOk(game.orientation)) return menu?.();
    pause();
    overlay.show('Tourne ton téléphone', game.orientation === 'portrait' ? 'Ce jeu se joue en portrait.' : 'Ce jeu se joue en paysage.');
  }

  overlay.pauseButton.addEventListener('click', pause, sig);
  addEventListener('keydown', (e) => {
    if (e.code !== 'Escape' && e.code !== 'KeyP') return;
    if (loop.running) pause();
    else if (menu === showPause) resume();
  }, sig);
  document.addEventListener('visibilitychange', () => document.hidden && pause(), sig);
  matchMedia('(orientation: portrait)').addEventListener('change', checkOrientation, sig);
  // Android peut verrouiller l'orientation (souvent seulement en plein écran) ; iOS jamais.
  if (game.orientation !== 'any') screen.orientation?.lock?.(game.orientation)?.catch(() => {});

  boot();
  checkOrientation();

  return {
    quit() {
      teardown();
      session.abort();
      screen.orientation?.unlock?.();
      document.body.classList.remove('playing');
      root.remove();
    },
  };
}
