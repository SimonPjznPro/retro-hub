# Retro Hub : feuille de route

| # | Étape | État |
|---|-------|------|
| 0 | Plan : arborescence, interface commune des jeux, choix techniques | ✅ |
| 1 | Squelette Vite + PWA installable + hub + déploiement GitHub Pages | ✅ |
| 2 | Modules `core` : boucle, inputs, audio, stockage, canvas, overlays, stickman (+ jeu « Labo ») | ✅ |
| 3 | Jeu 1 : **M. Coincé!!** (mâchoires en escalier) | ✅ |
| 4 | Jeu 2 : **M. Ouille!!** (grille, niveaux par menace, vagues croissantes, puis Inferno) | ✅ |
| 5 | Jeu 3 : **M. Naaan!!** (tapis roulant, bouton, jauge, dangers localisés) | ✅ |
| 6 | Module réseau PeerJS générique (code court / QR code, salon, « Labo réseau ») | ✅ |
| 7 | Jeu 4 : **Doodle Brigade** (shooter jetpack multi) | 🚧 |
| 7a | ↳ Physique, bottes à réaction, double joystick, caméra, carte (solo) | ✅ |
| 7b | ↳ Armes, chargeurs et recharge, grenades, trousses de soin, réapparition, caisses destructibles, bots (Entraînement) | ✅ |
| 7c | ↳ Multijoueur 2 à 6 (l'hôte simule, interpolation), deathmatch | 🚧 |
| 8 | Refonte graphique : identité visuelle commune, hub, vignettes, effets, polish des jeux | ⏳ |

## Idées en attente
- Doodle Brigade : mode équipes, bots dans les parties en ligne, prédiction locale du déplacement (si le jeu en 4G semble « mou »), plusieurs cartes.
- M. Coincé : modes gaucher / droitier, musique de fond.
- M. Ouille : choisir directement un niveau / une menace (records séparés), comme l'original.
- Cacher le « Labo » et le « Labo réseau » du hub (outils de test).
- Réseau : serveur relais (TURN) si la connexion échoue entre réseaux mobiles (4G/5G).
