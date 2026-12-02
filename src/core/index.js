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
// room : partie réseau (core/net.js) pour les jeux multi, transmise au jeu via core.room.
export function runGame(game, onQuit, room = null) {
  const multi = game.mode === 'multi';
  const session = new AbortController(); // listeners qui vivent tant que le jeu est ouvert
  const sig = { signal: session.signal };

  const root = document.createElement('div');
  root.className = 'game-shell'; // pas « game » : les jeux du salon utilisent cette classe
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
  let paused = false, over = false;

  function boot() {
    run = new AbortController();
    const input = createInput(stage, run.signal, toLocal);
    core = {
      canvas, ctx, size: game.size, loop, input, room, toLocal,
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
    paused = over = false;
    overlay.hide();
    teardown();
    boot();
  }

  function showPause() {
    menu = showPause;
    // En multi, "Rejouer" relancerait la partie chez soi seulement : on ne le propose pas.
    const buttons = multi ? [['Reprendre', resume], ['Menu', onQuit]] : [['Reprendre', resume], ['Rejouer', restart], ['Menu', onQuit]];
    overlay.show('Pause', multi ? 'La partie continue pour les autres.' : '', buttons);
  }

  function pause() {
    if (paused || over) return;
    paused = true;
    if (!multi) loop.stop(); // en multi, la simulation continue (l'hôte nourrit les autres joueurs)
    core.input.enabled = false;
    inst.pause?.();
    showPause();
  }

  function resume() {
    menu = null;
    paused = false;
    overlay.hide();
    core.input.enabled = true;
    inst.resume?.();
    if (!multi) loop.start();
  }

  // Appelé par le jeu quand le joueur a perdu (après son animation de mort).
  function gameOver(score) {
    over = true;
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
    if (!paused && !over) pause();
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
      root.remove();
      if (!document.querySelector('.game-shell')) document.body.classList.remove('playing'); // un autre jeu (salon) peut tourner encore
    },
  };
}
