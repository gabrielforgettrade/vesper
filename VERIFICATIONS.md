# Vesper R5 · Contrôle de la campagne

## Parcours manuel du 30 décembre 2026

Les essais ont utilisé les commandes du jeu dans Chromium, avec un profil neuf. Aucune modification du personnage, des ennemis, du butin ou de la sauvegarde par la console. Les mesures proviennent de l’interface et de lectures de l’état de la partie.

| Étape | Observation |
| --- | --- |
| [Départ](preuves/R5-Titre.png) | Nouvelle campagne, niveau 12, affichage en troisième personne. Le profil automatique a choisi Économie sur SwiftShader. |
| [Cloche](preuves/R5-Cloche.png) | Visée assistée activée avec T. La lance a éliminé deux ennemis. Le compteur est resté à 2 sur 6 après l’appel de quatre renforts, apparus à 5,5 mètres du héros. |
| [Renforts](preuves/R5-Garde.png) | Deux squelettes et deux molosses ont rejoint le combat. Le bouton d’appel a disparu. Fissure et Tourbillon ont permis de finir la rencontre. |
| [Sceau](preuves/R5-Sceau.png) | Six victoires, 1 164 XP et 9 pièces d’or. Trois dons proposés. |
| [Don](preuves/R5-Dons.png) | Lame sacrée, bonus de dégâts de 12 %. L’aperçu passe de 44–98 à 49–109. Le choix et les ressources ont suivi le personnage dans l’arène. |
| [Arène](preuves/R5-Boss.png) | Boss à 634 PV. La visée suit le boss et les attaques restent déclenchées par le joueur. |
| [Victoire](preuves/R5-Victoire.png) | Bilan à 10 149 XP et 39 pièces d’or. La hache Brise-Serment attend au sol. Fermeture complète de Chromium avant ramassage. |
| [Première reprise](preuves/R5-Reprise.png) | Le boss reste vaincu. Même don, même or, même expérience et une seule relique en attente. Ses identifiants de dépôt et d’objet sont identiques à ceux de la victoire. |
| [Ramassage](preuves/R5-Relique.png) | G récupère la hache. Le compteur de reliques attendues passe de un à zéro. |
| [Équipement](preuves/R5-Arsenal.png) | Brise-Serment remplace l’épée. L’arsenal estime les dégâts par seconde à 158 contre 83 avant équipement. Nouvelle fermeture complète du navigateur. |
| [Seconde reprise](preuves/R5-Reprise-Equipe.png) | Brise-Serment reste équipée, l’épée est dans le sac. Le héros dispose de 499 PV. Aucun doublon, aucun ennemi vivant et aucune récompense en attente. |
| [Bilan final](preuves/R5-Bilan-Final.png) | Victoire, 10 149 XP, 39 pièces d’or et Lame sacrée conservés. Le bilan indique que la relique est équipée. |

## Distribution et limites

Le HTML servi à l’identique sur la boucle locale par Vite 8.3.5 porte l’empreinte SHA-256 `ccbf5478ff1be04acd7d7502955e7a830550745cf4bf75e5f114cd28c76ba943`. Le fichier inclut les 189 modules et les licences. La vérification des empreintes et des entrées du ZIP ne requiert aucune exécution du jeu. Vite a signalé lors de l’analyse préalable un import virtuel résolu par la table d’imports du navigateur. Aucune exception JavaScript relevée lors des contrôles de la campagne.

Le navigateur géré limite l’ouverture directe des fichiers locaux. Le double-clic, la compatibilité sur d’autres navigateurs et la fluidité sur carte graphique restent à vérifier. Le rendu logiciel reste lent, avec un relevé à environ 3 images par seconde en combat. L’audio était coupé. Le mode Ultra, le duel libre, l’export JSON et les autres bénédictions n’ont pas été rejoués pendant cette passe. Les anciens points de reprise restent au format de R4.
