# Vesper — Le serment des cendres

Vesper est un prototype original de jeu de rôle et d’action en 3D à la troisième personne. Vous incarnez Aldren. Éliminez les quatre gardes et les deux mages, puis franchissez le sceau et défiez le Seigneur des cendres. Une victoire donne une arme légendaire. Choisissez une arme dans l’inventaire avant d’entamer le cycle suivant. Seule l’arme équipée vous accompagne avec votre niveau et votre expérience.

La première version propose un parcours court en solo, du pont à la cour, puis aux marches du parvis. Le cycle suivant conserve le même terrain et augmente les points de vie et la puissance des ennemis. Recharger la page relance une partie. Seuls les réglages de son et de qualité graphique sont mémorisés si le navigateur le permet.

## Jouer

Ouvrez **Vesper.html** dans un navigateur récent qui accepte WebGL 2. Le fichier autonome contient les images, les sons procéduraux, les polices et le catalogue. Il est distribué séparément de l’archive des sources. Si votre navigateur limite l’ouverture de fichiers locaux, utilisez l’aperçu privé ou lancez le projet avec Node.js. Un ordinateur avec accélération graphique est conseillé. Le menu propose trois niveaux de qualité.

| Commande | Action |
|---|---|
| ZQSD ou WASD | Se déplacer par rapport à la caméra |
| Clic droit maintenu et déplacement de la souris | Tourner la caméra et régler son inclinaison |
| Flèches gauche et droite, molette | Tourner la caméra, rapprocher ou éloigner la vue |
| Clic gauche ou F maintenu | Enchaîner trois coups. Les coups réussis rendent du mana |
| 1 | Lancer une boule de feu qui explose au contact |
| 2 | Ralentir les ennemis proches avec une nova de givre |
| 3 | Frapper une cible et ses voisins avec la foudre |
| Espace | Esquiver dans le sens du mouvement |
| R | Boire une potion qui rend 70 points de vie |
| E | Récupérer un butin proche. Au contact, le ramassage est automatique |
| I | Comparer les armes et changer d’équipement |
| J | Parcourir les archives et les crédits |
| H, Échap | Consulter les commandes, mettre le jeu en pause |

Sur écran tactile, déplacez le pouce sur le cercle de gauche, faites glisser le décor pour orienter la caméra et touchez les icônes d’action. Le mode paysage dégage le champ de vision. Le son démarre au premier geste.

## Installer les sources

Environnement utilisé pour la vérification — Node.js 24, npm 11 et Chromium. Vite 7 exige Node.js 20.19 ou 22.12 au minimum dans les branches correspondantes.

```sh
npm ci
npm run dev -- --port 3000 --strictPort
```

Ouvrez l’adresse indiquée par Vite. Pour construire et vérifier le jeu, laissez le serveur en marche pendant le test du navigateur.

```sh
npm test
npm run test:browser
npm run offline
```

Le test du navigateur utilise Playwright. La variable CHROMIUM_PATH permet de fournir le chemin d’un exécutable. Le test utilise sinon /usr/bin/chromium lorsqu’il existe, ou le Chromium de Playwright. GAME_URL permet de changer l’adresse de test. La commande `npm run offline` génère le site statique dans `dist/` et le fichier autonome dans `../Vesper.html`. Le module JavaScript unique facilite l’assemblage du HTML autonome et dépasse le seuil d’avertissement de taille de Vite.

## Poursuivre le développement

- [Étude des sources de données et licences](docs/SOURCES.md). Le catalogue local contient 673 fiches de référence. Six armes en quatre raretés, trois sorts et trois profils d’adversaires alimentent la version jouable.
- [Répartition proposée pour quatre sessions de développement](docs/SESSIONS.md). Les consignes sont prêtes à copier dans des sessions ayant accès à la même version de départ.
- Les règles et la simulation sont dans `src/rules.js`, `src/game.js`, `src/terrain.js` et `src/ai.js`. Elles sont testables sans moteur graphique. Les tests couvrent le chemin complet vers la victoire et le passage au cycle suivant.
- `src/main.js` coordonne le clavier, la souris, le tactile, la caméra et le rendu Three.js. `src/world.js`, `src/hero.js`, `src/foes.js`, `src/fx.js` et `src/pipeline.js` composent la scène. Les sons sont synthétisés par Web Audio.
- Les cimes et la cathédrale lointaine constituent un panorama. La zone explorée, les personnages, les projectiles et le combat sont en 3D. La simulation de la cape peut traverser ponctuellement une pièce d’armure lors d’une roulade. Les performances dépendent du matériel, particulièrement en rendu logiciel.

## Ressources visuelles et dépendances

Les personnages, objets et architectures sont construits par le code du jeu. Le panorama et la planche d’icônes ont été générés pour Vesper. Les cartes de couleur, de normales et de rugosité proviennent de Poly Haven, sous [CC0](https://polyhaven.com/license).

| Ressource | Auteur | Usage |
|---|---|---|
| [Cobblestone Floor 03](https://polyhaven.com/a/cobblestone_floor_03) | Rob Tuytel | Sol du pont et des cours |
| [Castle Brick 01](https://polyhaven.com/a/castle_brick_01) | Rob Tuytel | Murs, piliers et arches |
| [Dark Rock 02](https://polyhaven.com/a/dark_rock_02) | Amal Kumar | Marches et pierre de taille |

Le fichier autonome inclut les notices de Three.js (MIT), de Cinzel et d’Alegreya Sans (SIL Open Font License). L’attribution du SRD 5.1 et la description des adaptations figurent dans les archives du jeu et dans [le rapport des sources](docs/SOURCES.md). Les licences des ressources importées restent applicables. Le projet n’est pas publié sur un dépôt distant.
