# Vesper · Le Serment des Cendres

**R5 · La cloche des Veilleurs** est un prototype de jeu de rôle et d’action 3D pour ordinateur. Explore la crypte d’Aldren, équipe le butin et choisis un don pour affronter le Seigneur des cendres en troisième personne.

[**Télécharger le jeu R5 · ZIP de 4,2 Mo**](https://github.com/gabrielforgettrade/vesper/raw/refs/heads/vigile-r5/Vesper-R5-Jeu.zip) · [Commandes et sauvegardes](JOUER.md) · [Vérifications](VERIFICATIONS.md) · [Sources](travail/)

![Menu de Vesper R5 avec la crypte en arrière-plan](preuves/R5-Titre.png)

## Jouer

Extrais le ZIP puis ouvre **Vesper-R5.html** dans un navigateur récent avec WebGL 2. Les modules et ressources nécessaires sont intégrés au fichier. Le navigateur de vérification impose un serveur local. Les essais ont utilisé le même fichier servi par Vite. Prévois un clavier, une souris et une accélération graphique matérielle.

- **Campagne**. Vaincs six sentinelles pour ouvrir le sceau. Après deux victoires, appuie sur **B** pour attirer le reste de la garde. Tu peux aussi explorer les salles à ton rythme.
- **Combat**. Active la visée assistée avec **T**, lance une attaque à distance avec **4**, maintiens **X** au contact, esquive avec **Espace** et soigne-toi avec **H**.
- **Récompenses**. Ramasse avec **G**, équipe avec **I** et ouvre le refuge avec **M**. Une fois le sceau ouvert, **B** permet de choisir une bénédiction et de rejoindre l’arène.
- **Duel libre**. Le menu donne accès au boss pour s’entraîner sans modifier la campagne.
- **Sauvegarde**. Avant de changer de navigateur ou de déplacer le fichier, utilise **Échap → Exporter la partie**. Le fichier JSON peut être ouvert comme copie temporaire. Exporte-le à nouveau avant de quitter pour conserver les changements.

## Ce qui change

La cloche appelle uniquement le nombre de gardes manquants. Elle ne donne aucune victoire gratuite et refuse les positions bloquées. La visée assistée reste facultative et respecte les obstacles. En cas d’échec d’écriture d’un point de reprise actif, le héros reste dans la crypte avant le passage à l’arène.

Une campagne a été jouée de la crypte jusqu’à la victoire. Deux redémarrages ont permis de retrouver successivement la relique au sol puis équipée. [Voir le bilan final](preuves/R5-Bilan-Final.png).

## Origines et licences

Vesper adapte [The Ninth Vigil](https://github.com/iamlukethedev/The-Ninth-Vigil/tree/d476c9ba4ac39cee16c7391aa9c9bcc76acf7aa8) de iamlukethedev sous [licence MIT](travail/LICENSE). Le HTML intègre [Three.js 0.185.1](LICENCE-THREE.txt). Les [catalogues de référence](travail/src/vesper/data/) sont issus du SRD 5.1 et adaptés pour les archives du jeu. Ils regroupent 37 armes, 319 sorts, 317 monstres et 239 objets. Les fiches de référence ne correspondent pas toutes à des éléments jouables.

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

[Version publique précédente](https://github.com/gabrielforgettrade/vesper/tree/f259dd35aa40853e235c324954e5028f5f762638) · [Assemblage du HTML](ASSEMBLAGE.md) · [Empreinte du ZIP](Vesper-R5-Jeu.zip.sha256)
