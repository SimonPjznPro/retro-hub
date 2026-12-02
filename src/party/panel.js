import './party.css';
import qrcode from 'qrcode-generator';
import { cleanCode } from '../core/netutil.js';
import { save } from '../core/store.js';
import { salon, onSalon, request, createSalon, joinSalon, leave, backToLive, myName } from './salon.js';
import { games, loc, esc, t, COLORS } from './registry.js';

// Panneau « Salon » sur le côté : créer / rejoindre un salon, inviter (code, QR, lien), joueurs,
// fantômes. Il reste ouvert pendant qu'on parcourt le hub ; on lance un jeu depuis le menu du jeu.
// Large écran : ancré à droite ; téléphone : glisse par-dessus le hub.
let el = null;

export function openPanel(code) {
  document.body.classList.add('salon-open');
  if (code) el.querySelector('.sp-code').value = code;
}
const closePanel = () => document.body.classList.remove('salon-open');

export function mountPanel() {
  const tab = document.createElement('button');
  tab.className = 'salon-tab';
  tab.onclick = () => (document.body.classList.contains('salon-open') ? closePanel() : openPanel());
  el = document.createElement('aside');
  el.className = 'salon-panel party';
  el.innerHTML = `
    <header><h2>Salon</h2><button class="sp-close" aria-label="Fermer">✕</button></header>
    <p class="sp-error party-error" role="alert"></p>
    <p class="sp-busy" hidden></p>
    <div class="sp-home">
      <p class="note">Joue à plusieurs : crée un salon, invite tes amis, puis choisis un jeu « multi » dans la liste.</p>
      <label>Ton pseudo <input class="sp-name" maxlength="20" autocomplete="off"></label>
      <button class="primary sp-create">Créer un salon</button>
      <div class="row"><input class="sp-code party-code" placeholder="CODE" maxlength="4" autocomplete="off"><button class="sp-join">Rejoindre</button></div>
    </div>
    <div class="sp-room" hidden>
      <div class="party-invite"><div><span>${t('roomCode')}</span><div class="code"></div></div><div class="party-qr"></div></div>
      <button class="sp-copy">${t('copyLink')}</button>
      <p class="note sp-link"></p>
      <h3>${t('players')}</h3>
      <ul class="sp-players"></ul>
      <button class="sp-bot" hidden>${t('addGhost')}</button>
      <div class="sp-game"></div>
      <p class="note sp-hint"></p>
      <button class="sp-leave">${t('leave')}</button>
    </div>`;
  document.body.append(tab, el);
  const $ = (s) => el.querySelector(s);

  const name = $('.sp-name');
  name.value = myName() === 'Joueur' ? '' : myName();
  name.oninput = () => save('name', name.value.trim());
  $('.sp-close').onclick = closePanel;
  $('.sp-create').onclick = createSalon;
  $('.sp-join').onclick = () => {
    const c = cleanCode($('.sp-code').value);
    if (c) joinSalon(c);
    else salon.error = t('badCode'), draw();
  };
  $('.sp-code').onkeydown = (e) => {
    if (e.key === 'Enter') $('.sp-join').click();
  };
  $('.sp-bot').onclick = () => request('addBot', { name: `${t('ghost')} ${salon.room.players.filter((p) => p.bot).length + 1}` });
  $('.sp-leave').onclick = leave;

  function draw() {
    const { room, busy, error } = salon;
    tab.textContent = room ? `Salon ${room.code} · ${room.players.length}` : 'Salon';
    tab.classList.toggle('on', !!room);
    $('.sp-error').textContent = error;
    $('.sp-busy').hidden = !busy;
    $('.sp-busy').textContent = busy;
    $('.sp-home').hidden = !!room || !!busy;
    $('.sp-room').hidden = !room;
    if (!room) return;

    $('.code').textContent = room.code;
    const link = `${location.origin}${location.pathname}#/salon/${room.code}`;
    if ($('.party-qr').dataset.code !== room.code) {
      const qr = qrcode(0, 'M');
      qr.addData(link);
      qr.make();
      $('.party-qr').innerHTML = qr.createSvgTag({ cellSize: 3, margin: 2 });
      $('.party-qr').dataset.code = room.code;
      $('.sp-link').textContent = '';
    }
    $('.sp-copy').onclick = async () => {
      const ok = await navigator.clipboard?.writeText(link).then(() => true, () => false);
      $('.sp-link').textContent = `${ok ? t('copied') + ' — ' : ''}${link}`;
    };
    $('.sp-players').innerHTML = room.players.map((p, i) => `<li style="opacity:${p.online || p.bot ? 1 : 0.45}">
      <span style="color:${COLORS[i]}">●</span> ${p.bot ? '👻 ' : ''}${esc(p.name)}${i === 0 ? ' 👑' : ''}${i === room.me ? ` (${t('you')})` : ''}
      ${room.isHost && i > 0 && !room.state ? `<button class="kick" data-i="${i}" aria-label="${t('kick')}">✕</button>` : ''}</li>`).join('');
    $('.sp-players').querySelectorAll('.kick').forEach((b) => (b.onclick = () => request('kick', { index: +b.dataset.i })));
    $('.sp-bot').hidden = !room.isHost || !!room.state;

    // Partie en cours : y retourner (et l'arrêter, pour l'hôte)
    const g = room.state && games[room.gameId];
    $('.sp-game').innerHTML = g ? `<p><b>${t('liveOn')} : ${esc(loc(g.meta.name))}</b></p>
      ${g.live ? (salon.liveLeft ? `<button class="primary sp-back">${t('liveBack')}</button>` : '') : `<a class="primary sp-table" href="#/table">Aller à la table</a>`}
      ${room.isHost ? `<button class="sp-stop">${t('backLobby')}</button>` : ''}` : '';
    $('.sp-back')?.addEventListener('click', backToLive);
    $('.sp-table')?.addEventListener('click', closePanel);
    $('.sp-stop')?.addEventListener('click', () => request('lobby'));
    $('.sp-hint').textContent = room.state ? '' : room.isHost
      ? 'Choisis un jeu « multi » dans la liste du hub et lance-le : il démarre pour tout le salon.'
      : "L'hôte choisit le jeu dans la liste du hub.";
  }
  onSalon(draw);
  draw();
}
