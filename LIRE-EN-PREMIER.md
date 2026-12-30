# Vesper · Le refuge des Veilleurs · R3

**Prototype local pour navigateur.** La livraison inclut les sources, les captures directes du jeu, les notes de vérification et le correctif depuis R2. Les captures ont été faites en local dans Chromium. Le jeu n’est pas publié. Les profils du navigateur, sauvegardes, dépendances et caches sont exclus.

## Graphismes et commandes

Dans Vesper, le paramètre `?q=ultra&photo=1` charge la crypte en troisième personne et met le combat en pause après la préparation du niveau. Si une partie existe déjà, le choix de reprise a priorité. Le paramètre `?q=ultra` seul lance le jeu en mode détaillé. Le paramètre `?q=eco` conserve les volumes simplifiés de R2 pour les machines à rendu logiciel. Les réglages par défaut restent adaptatifs.

- **F2** ouvre le mode photo en troisième personne. Les flèches règlent l’angle, Maj affine le mouvement et Page haut ou Page bas ajuste la distance. **H** affiche ou masque l’interface. F2 ou Échap reprend le combat.
- En jeu, **C** bascule entre vue à la troisième personne et vue isométrique. La molette règle la distance. ZQSD ou WASD déplace le personnage. **V** recentre la vue derrière lui.
- Clic gauche pour avancer ou frapper une cible, clic droit pour Tourbillon, touches **1 à 5** pour les compétences. **G** ramasse, **I** ouvre le sac, **J** les archives, **H** consomme une potion.
- **M** ouvre le refuge et suspend les combats. **B** permet de choisir le don à six éliminations puis d’ouvrir le bilan après la victoire. Échap ouvre la pause.

## Ce qui est jouable

1. Le rendu Ultra de The Ninth Vigil conserve les passes de post-traitement et les matériaux du moteur. Les brasiers emploient désormais les flammes animées du module de décor. Les sources lumineuses s’allument immédiatement sur une première image figée. Le recadrage réinitialise le flou de mouvement. Des tentures plissées et un reliquaire de bronze donnent une identité à la nef.
2. Les 912 références du SRD 5.1 alimentent quatre systèmes. Les caractéristiques des **37 armes** déterminent les gravures. Les **319 sorts** deviennent des runes passives. Les **317 créatures** déterminent les contrats. Les **239 objets magiques** fournissent des sceaux par famille. Les fiches peuvent partager un même bonus. Les noms de référence restent en anglais quand la traduction manque.
3. Les trois voies Sentinelle, Traqueur et Arcaniste partagent le personnage et les attaques de base. Chacune ajoute un bonus et réduit de 20 % la recharge d’une compétence. Une rune se débloque à deux éliminations et le choix Acier ou Ferveur à cinq. Ces choix engagent le personnage pour le serment.
4. Après une première élimination, le contrat facultatif mène à l’Ossuaire des échos, une variante procédurale de la crypte. L’écho utilise une des six familles de monstres existantes. Sa vie et la prime dépendent de la fiche. **Trajet sans retour.** Les pièces ordinaires laissées au sol disparaissent. Le sac, les pièces portées et les reliques dues suivent le héros. Partir pour le boss avant de remplir le contrat fait perdre sa prime.
5. La défaite de l’écho accorde une prime et deux éclats de fer. La forge propose alors des gants et des bottes légendaires de la Vigile des cendres, une fabrication par pièce. Porter les deux active le bonus d’ensemble de 120 en armure et de 8 points de résistance au feu.
6. Le marchand du refuge propose une potion à 8 or et un éclat de fer à 10 or. La gravure d’arme et le sceau de cuirasse consomment chacun un éclat. Un motif suit son emplacement et son effet est suspendu si celui-ci est vide.

## Conservation des parties

R3 consulte `vesper-vigile:serment:v2` dans le stockage local du navigateur puis, si cette clé est absente, tente la lecture de `vesper-vigile:serment:v1` de R1/R2. Seule la clé v2 reçoit les nouvelles écritures. Les sauvegardes dépendent du navigateur, du profil, du protocole, du nom d’hôte et du port. Le même nom d’hôte avec un port différent ne donne pas accès aux anciennes parties. En cas d’incompatibilité, l’écriture est suspendue. À la reprise, les combats redémarrent à l’entrée de la zone.

## Origine et droits

- R2, révision locale `b30280992c762adbd5c8eae655ee8cedc88abb89`, issue du rapprochement Cloud 02 et livraison 03. R3 est un dérivé local.
- [The Ninth Vigil](https://github.com/iamlukethedev/The-Ninth-Vigil/tree/d476c9ba4ac39cee16c7391aa9c9bcc76acf7aa8), © 2026 iamlukethedev, [licence MIT](travail/LICENSE). Modifications du rendu, de la caméra, du combat et de la progression de Vesper. Les compositions graphiques ajoutées sont procédurales. Aucun fichier de Diablo n’a été ajouté.
- This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.
- [Fiches sources et attribution](travail/src/vesper/data/catalogue.json) et [objets](travail/src/vesper/data/objets.json). Les règles de Vesper adaptent les valeurs au combat en temps réel. Les crédits restent accessibles dans les archives.
- [Relevé R2 des 18 dépendances](PAQUETS.csv) et [versions verrouillées](travail/package-lock.json). Aucun nouveau paquet.


## Lire la livraison

[Vue à l’épaule](preuves/Vesper-Ultra-Epaule.png) · [Vue avec interface](preuves/Vesper-Ultra-HUD.png) · [Parcours vérifié et limites](VERIFICATIONS.md) · [Journal](REPRISE.md) · [Différence depuis R2](DEPUIS-R2.patch) · [Inventaire SHA-256](SHA256-R3.txt)

Révision locale R3 `c6f6bb374c0d95b8ff3eb0b2706b2858be3cf853` sur la branche `vigile-r3`. Le dossier [travail](travail/) contient déjà les changements du correctif. Le fichier de différence sert à relire les modifications par rapport à R2. Les archives de référence sont inchangées.
