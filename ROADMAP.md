# Retro Hub : feuille de route

| # | Étape | État |
|---|-------|------|
| 0 | Plan : arborescence, interface commune des jeux, choix techniques | ✅ |
| 1 | Squelette Vite + PWA installable + hub + déploiement GitHub Pages | ✅ |
| 2 | Modules `core` : boucle, inputs, audio, stockage, canvas, overlays, stickman (+ jeu « Labo ») | ✅ |
| 3 | Jeu 1 : **Mr. Squeeze!** (mâchoires en escalier) | ✅ |
| 4 | Jeu 2 : **Mr. Ouch!** (grille, niveaux par menace, vagues croissantes, puis Inferno) | ✅ |
| 5 | Jeu 3 : **Mr. Nope!** (tapis roulant, bouton, jauge, dangers localisés) | ✅ |
| 6 | Module réseau PeerJS générique (code court / QR code, salon, « Labo réseau ») | ✅ |
| 7 | Jeu 4 : **Doodle Brigade** (shooter jetpack multi) | 🚧 |
| 7a | ↳ Physique, bottes à réaction, double joystick, caméra, carte (solo) | ✅ |
| 7b | ↳ Armes, chargeurs et recharge, grenades, trousses de soin, réapparition, caisses destructibles, bots (Entraînement) | ✅ |
| 7c | ↳ Multijoueur 2 à 6 (l'hôte simule, interpolation), deathmatch | ✅ |
| 8 | Refonte graphique : une DA propre à chaque jeu | ✅ |
| 8a | ↳ Hub épuré (angles droits, police Archivo), stickman sans visage à grosse tête | ✅ |
| 8b | ↳ Mr. Squeeze : sombre, néons qui soulignent les formes, quasi sans texture | ✅ |
| 8c | ↳ Mr. Ouch : décor et projectiles semi-réalistes, flèches d'alerte en dégradé | ✅ |
| 8d | ↳ Mr. Nope : décor réaliste, beaux effets visuels | ✅ |
| 8e | ↳ Doodle Brigade : soldat personnalisable (tête, torse, bras, jambes) + menu | ✅ |
| 9 | Fusion de PartyZone : salon de jeux de société, le navigateur de l'hôte fait le serveur | ✅ |
| 9a | ↳ Moteur du salon (lien / QR, fantômes, retour après rechargement) + Morpion et 4 en ligne | ✅ |
| 9b | ↳ Doodle Brigade en ligne lancé depuis le salon (fantômes = bots, retour après rechargement) | ✅ |
| 9c | ↳ Les autres jeux de PartyZone (Blackjack, Boom Immo, Dames, Échecs, 8 américain, Le Menteur, Dés menteurs, Poker, Président, Qui suis-je ?, Course Folle), Encore !, Memory+ | ✅ |
| 9d | ↳ Un seul hub : chaque jeu de société a sa carte, salon dans un panneau latéral qui reste ouvert, lancement depuis le menu du jeu | ✅ |
| 10 | Nouveaux jeux du salon : Petits chevaux, Bataille navale, Dessine-moi ça, Quiz | ✅ |

## Idées en attente
- Doodle Brigade : mode équipes, bots dans les parties en ligne, prédiction locale du déplacement (si le jeu en 4G semble « mou »), plusieurs cartes.
- Mr. Squeeze : modes gaucher / droitier, musique de fond.
- Mr. Ouch : choisir directement un niveau / une menace (records séparés), comme l'original.
- Réseau : serveur relais (TURN) si la connexion échoue entre réseaux mobiles (4G/5G).
