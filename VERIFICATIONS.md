# Contrôles locaux de R3

## Graphismes

- [Vue de jeu en Ultra](preuves/Vesper-Ultra.png) et [interface affichée avec H](preuves/Vesper-Ultra-HUD.png). [Cadrage à l’épaule](preuves/Vesper-Ultra-Epaule.png). Images brutes du navigateur, sans montage, sans retouche et sans génération d’image.
- La [vue de travail avant correction](preuves/ultra-01.png) a le même point de départ que la vue finale. Elle documente les cônes noirs, la lumière de la crypte et le sol surexposé.
- Vite en boucle locale sur le port 5191 et Chromium isolé. Profil Ultra demandé et observé sur WebGL 2 avec ANGLE et SwiftShader. Scène dungeon, troisième personne active, champ de vision de 54°, tampon de 1 600 × 857 pixels. Le rendu économique est désactivé. Le moteur signale 14 sources ponctuelles actives et 31 instances de flammes de type fire.
- Passes observées sur la première image stabilisée en pause · rendu, exposition automatique, occlusion ambiante GTAO et composition, reflets SSR, exposition, halo, lumière volumétrique, profondeur de champ, flou de mouvement, sortie, étalonnage, grain, lentille et anticrénelage. La présence d’une passe ne mesure pas l’intensité de son effet. La crypte initiale rapporte une région accessible et 0 m² de surface isolée.
- Le budget de textures du moteur atteint 150 Mo. Le moteur réduit alors certaines cartes suivantes à 512 pixels. Le calcul logiciel exige plusieurs dizaines de secondes pour un nouveau cadrage. Ces images en pause ne démontrent aucune fréquence d’affichage jouable en Ultra sur ce poste. Il reste à mesurer les performances sur carte graphique dédiée.
- Une mention de l’ennemi au-dessus de sa barre provient du générateur de noms anglais de The Ninth Vigil. Les échos du contrat reprennent désormais le nom de leur fiche.

## Périmètre

Les vérifications portent sur des manipulations manuelles dans Chromium et la lecture des sources. Ni compilation de production, ni suite de tests automatisés, ni lancement de l’archive originale. Aucune publication. Les éléments de contrôle du jeu sont des constats de cette passe. L’essai complet de R2 ne tient pas lieu d’essai de R3.

## Parcours manuel en profil économique

- [Choix des voies](preuves/R3-Voies.png). Le Traqueur démarre au niveau 12 avec 322 PV. La chance critique passe de 8,4 % à 12,4 %. Le Glaive de foudre abat une sentinelle et le contrat devient accessible à 1/6.
- [Contrat](preuves/R3-Contrat.png). Voyage vers l’Ossuaire des échos avec la cible Rat. L’instance correspond à la graine 20261231. Le relevé de navigation donne 1 750,5 m² accessibles, aucune zone isolée et aucune cellule de porte en conflit. La cible est un squelette de 91 PV. Son nom apparaît dans la zone et sur la barre du champion.
- Tourbillon, puis [rune et maîtrise](preuves/R3-Traqueur.png). Le compteur passe à 5/6. Liaison d’Animal Friendship, puis choix Acier. Les dégâts affichés passent de 44–98 à 47–104. Achat d’un éclat de fer, solde de 16 à 6 or. Inscription du motif Hache de guerre, fer de 1 à 0, dégâts de 49–109. Les dépenses et les bonus sont enregistrés.
- Le premier placement de l’écho le laissait derrière des obstacles. Remplacement par une sélection parmi les points réservés à l’ennemi, à distance du héros, avec contrôle du dégagement sur le trajet direct.
- [Écran de reprise](preuves/R3-Reprise.png) après rechargement de la page avec 6/6, niveau 12, 1 164 XP, 6 or, voie Traqueur et épée rare dans l’Ossuaire.
- [Victoire](preuves/R3-Victoire.png) et ramassage de Dernière Vigile. [Bilan après rechargement puis Continuer](preuves/R3-Apres-Reprise.png). À chaque lecture, les deux reliques portent les mêmes identifiants, `vesper:5` et `vesper:23`, avec 12 223 XP, 93 or, niveau 12, et trois potions. Les gants et bottes sont équipés et le premier palier d’ensemble reste actif. La voie, la rune, la maîtrise, les deux motifs, l’état du contrat et le don sont restitués. Aucun ennemi vivant, aucun dépôt garanti en attente. Aucune nouvelle prime au chargement.

## Limites et suite

Les six axes ont une première intégration. Le parcours testé est celui d’un Traqueur avec un contrat Rat et Lame sacrée. Les autres combinaisons, le transfert d’une ancienne sauvegarde v1, les pannes d’écriture, le sac plein, la mort du héros et la reprise d’un combat de boss en cours restent à essayer sur R3. Les contrats exploitent six modèles et des règles communes. L’Ossuaire est une variation procédurale du donjon. La priorité suivante est de cadrer le boss entier à courte distance puis de mesurer le rendu Ultra en mouvement sur une machine équipée d’une carte graphique. Les essais de combat en profil économique ne valident pas la fluidité d’Ultra.
