import { createSticks, drawStick, STICK_R } from '../../core/joystick.js';
import { isTouch } from '../../core/screen.js';
import { shoulder } from './combat.js';
import { W, H, ZOOM, drawButton } from './draw.js';

// Commandes de Doodle Brigade (tactile + PC), communes au solo et au multi.
// Stick gauche = bouger (vers le haut = bottes). Stick droit = viser ; au-delà de l'anneau = tirer.
// Si on lâche le stick droit, le soldat garde sa dernière visée.
// Boutons : grenade et recharger. PC : flèches / ZQSD / WASD, Espace = bottes, souris = viser,
// clic gauche = tirer, clic droit ou G = grenade, R = recharger.
const DEAD_ZONE = 0.18, AIM_AT = 0.25;
export const FIRE_AT = 0.8; // seuil de tir du stick droit (fraction du rayon)
const BUTTONS = {
  grenade: { x: W - 40, y: H - 165, r: 22 },
  reload: { x: W - 96, y: H - 150, r: 20 },
};
const KEYS = {
  left: ['ArrowLeft', 'KeyA', 'KeyQ'], right: ['ArrowRight', 'KeyD'],
  fly: ['ArrowUp', 'KeyW', 'KeyZ', 'Space'], grenade: ['KeyG'], reload: ['KeyR'],
};

export function createControls(core) {
  const { signal } = core;
  const stage = core.canvas.parentElement;
  const buttonAt = (p) => Object.keys(BUTTONS).find((k) => Math.hypot(p.x - BUTTONS[k].x, p.y - BUTTONS[k].y) < BUTTONS[k].r + 8);
  const sticks = createSticks(stage, signal, core.toLocal, W, (p) => !!buttonAt(p));
  const keys = new Set();
  const pressed = new Map(); // pointerId -> bouton tenu
  let mouse = null, mouseFire = false, aim = 0;
  let touch = isTouch(); // commandes tactiles affichées (passe à vrai au premier doigt posé)
  stage.style.cursor = 'crosshair';

  addEventListener('keydown', (e) => {
    if (Object.values(KEYS).flat().includes(e.code)) (keys.add(e.code), e.preventDefault());
  }, { signal });
  addEventListener('keyup', (e) => keys.delete(e.code), { signal });
  stage.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
  stage.addEventListener('pointermove', (e) => e.pointerType === 'mouse' && (mouse = core.toLocal(e.clientX, e.clientY)), { signal });
  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') touch = true;
    const b = e.pointerType !== 'mouse' && buttonAt(core.toLocal(e.clientX, e.clientY));
    if (b) pressed.set(e.pointerId, b);
    else if (e.pointerType === 'mouse') e.button === 2 ? pressed.set(e.pointerId, 'grenade') : (mouseFire = true);
  }, { signal });
  const up = (e) => {
    pressed.delete(e.pointerId);
    if (e.pointerType === 'mouse') mouseFire = false;
  };
  stage.addEventListener('pointerup', up, { signal });
  stage.addEventListener('pointercancel', up, { signal });
  const held = (action) => KEYS[action].some((k) => keys.has(k)) || [...pressed.values()].includes(action);

  return {
    // me : soldat contrôlé (pour viser à la souris), cam : caméra.
    read(me, cam) {
      const L = sticks.left, R = sticks.right, r = Math.hypot(R.x, R.y);
      let mx, fly;
      if (L.active) {
        mx = Math.abs(L.x) > DEAD_ZONE ? L.x : 0;
        fly = L.y < -0.45; // pousser le stick vers le haut = bottes
      } else {
        mx = held('right') - held('left');
        fly = held('fly');
      }
      if (R.active && r > AIM_AT) aim = Math.atan2(R.y, R.x);
      else if (mouse && me) {
        const s = shoulder(me);
        aim = Math.atan2(mouse.y / ZOOM - (s.y - cam.y), mouse.x / ZOOM - (s.x - cam.x));
      } // sinon : on garde la dernière visée
      return { mx, fly, aim, fire: (R.active && r >= FIRE_AT) || mouseFire, grenade: held('grenade'), reload: held('reload') };
    },
    get aiming() {
      return sticks.right.active && Math.hypot(sticks.right.x, sticks.right.y) > AIM_AT;
    },
    get firing() {
      return sticks.right.active && Math.hypot(sticks.right.x, sticks.right.y) >= FIRE_AT;
    },
    draw(ctx, me) {
      if (!touch) {
        // PC : rappel des touches à la place des sticks
        ctx.save();
        ctx.fillStyle = 'rgba(247,243,232,.8)';
        ctx.fillRect(0, H - 24, W, 24);
        ctx.globalAlpha = 0.7;
        ctx.fillStyle = '#16161d';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('ZQSD / flèches : bouger · Espace : bottes · Souris : viser · Clic : tirer · Clic droit ou G : grenade · R : recharger', W / 2, H - 10);
        ctx.restore();
        return;
      }
      drawStick(ctx, sticks.left, STICK_R + 30, H - STICK_R - 24, 'Bouger · haut = bottes');
      drawStick(ctx, sticks.right, W - STICK_R - 30, H - STICK_R - 24, 'Viser · loin = tirer', FIRE_AT);
      drawButton(ctx, BUTTONS.grenade, 'grenade', me?.grenades ?? 0, held('grenade'));
      drawButton(ctx, BUTTONS.reload, 'reload', '', held('reload'), me?.reloading > 0);
    },
  };
}

