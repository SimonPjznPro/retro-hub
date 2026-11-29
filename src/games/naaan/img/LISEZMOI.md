# Textures de Mr. Nope!

Les images actuelles sont **provisoires** (générées par code). Pour en changer une, remplace le fichier
en gardant **le même nom, le même format et les mêmes dimensions** (ou des proportions identiques :
une image 2 fois plus grande marche aussi). Vue **de côté**, éclairage venant **du haut** (lampes au plafond).
Toutes les images sont affichées à la moitié de leur taille (écran du jeu : 640 × 360).

| Fichier | Dimensions | Fond | Rôle |
|---|---|---|---|
| `fond.jpg` | 1280 × 720 | opaque | Mur de l'usine, écran entier. Le bandeau du haut (88 px) est couvert par la jauge, le bas (à partir de 592 px) par le tapis. Les lampes et leurs cônes de lumière sont ajoutés en code, aux x = 360 et 860. Garder un fond sombre : les effets lumineux ressortent mieux. |
| `tapis.jpg` | 256 × 52 | opaque, raccordable **horizontalement** | Bande du tapis roulant, vue de côté. Elle défile vers la droite. |
| `socle.jpg` | 512 × 76 | opaque, raccordable **horizontalement** | Carter de la machine, sous le tapis. |
| `pics.png` | 120 × 504 | **transparent** | Mur hérissé à droite. Les pointes occupent les 32 px de gauche et pointent vers la gauche. |
| `machine.png` | 96 × 112 | **transparent** | Boîtier du bouton. Le bouton sort de sa face droite, à mi-hauteur (y = 32 à 80). |
| `bouton.png` | 32 × 48 | **transparent** | Gros bouton vu de côté, bombé vers la droite. Il s'enfonce de 8 px quand on appuie. |
| `bestiole.png` | 64 × 64 | **transparent** | La bestiole qui tombe, vue de côté, centrée. Les ailes sont ajoutées en code au-dessus. |

L'électricité, les étincelles, la lumière, la fumée, le jus de bestiole, le sang et le câble vers la
jauge sont dessinés en code.
