// Couche d'interface en DOM au-dessus du canvas : bouton pause + panneau (pause, game over, rotation).
export function createOverlay(parent) {
  const ui = document.createElement('div');
  ui.className = 'ui';
  ui.innerHTML = `
    <button class="ui-pause" aria-label="Pause"><svg viewBox="0 0 10 10" width="14" height="14"><path d="M2 1h2v8H2zM6 1h2v8H6z" fill="currentColor"/></svg></button>
    <div class="ui-panel" hidden><h2></h2><p></p><div class="ui-buttons"></div></div>`;
  parent.append(ui);
  const panel = ui.querySelector('.ui-panel');
  const box = ui.querySelector('.ui-buttons');

  return {
    pauseButton: ui.querySelector('.ui-pause'),
    // buttons : [[libellé, action], ...]. delay : ms pendant lesquels les boutons sont inactifs,
    // pour qu'un tap frénétique de fin de partie ne relance pas par accident.
    show(title, text, buttons = [], delay = 0) {
      panel.querySelector('h2').textContent = title;
      panel.querySelector('p').textContent = text;
      box.replaceChildren(...buttons.map(([label, action]) => {
        const b = document.createElement('button');
        b.textContent = label;
        b.onclick = action;
        b.disabled = delay > 0;
        return b;
      }));
      panel.hidden = false;
      const enable = () => {
        for (const b of box.children) b.disabled = false;
        box.firstChild?.focus(); // Entrée/Espace déclenche le 1er bouton au clavier
      };
      if (delay > 0) setTimeout(enable, delay);
      else enable();
    },
    hide() {
      panel.hidden = true;
    },
  };
}
