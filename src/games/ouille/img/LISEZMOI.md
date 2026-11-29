# Textures de Mr. Ouch!

Les images actuelles sont **provisoires** (générées par code). Pour en changer une, remplace le fichier
en gardant **le même nom, le même format et les mêmes dimensions** (ou des proportions identiques :
une image 2 fois plus grande marche aussi). Vue **de dessus**, lumière venant **d'en haut à gauche**.

| Fichier | Dimensions | Fond | Rôle |
|---|---|---|---|
| `fond.jpg` | 1280 × 720 | opaque | Décor derrière le plateau (écran entier). Le centre est caché par le plateau, les côtés portent le score et le niveau : garder ces zones assez sombres et calmes. |
| `sol.jpg` | 512 × 512 | opaque, **raccordable** | Sol de la grille. 4 × 4 dalles de 128 px : **1 dalle = 1 case**. |
| `bordure.jpg` | 512 × 512 | opaque, **raccordable** | Cadre autour de la grille (où arrivent les flèches). Affiché à environ 1/3 de sa taille. |
| `pilier.jpg` | 512 × 128 | opaque | Vérin vu de côté, axe horizontal, 128 px = l'épaisseur. **Tête à gauche** (les 176 premiers px) : elle est dessinée au bout qui avance ; **la tige** (le reste, raccordable) est répétée derrière jusqu'au mur. Si la tête change de largeur, ajuster `PILLAR_HEAD` dans `draw.js`. |
| `rocher.png` | 256 × 256 | **transparent** | Rocher vu de dessus, centré, rond (rayon 120 px). Affiché sans rotation (la lumière peinte reste juste) : il tressaute et soulève de la poussière. |
| `boulet.png` | 256 × 256 | **transparent** | Boulet de canon vu de dessus, centré, rond (rayon 120 px). |
| `missile.png` | 256 × 96 | **transparent** | Missile vu de côté, **pointe vers la droite**. |

Le laser, les flèches d'alerte, les ombres, la fumée et le tireur sont dessinés en code.
