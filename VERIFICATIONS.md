# Vesper R6 · Essais du 30 décembre 2026

## Parcours effectué

Essais manuels avec les commandes du jeu dans Chromium, en WebGL 2 sur SwiftShader. Les observations viennent de l’interface et de lectures du moteur et du stockage local. Le personnage, les ennemis, les récompenses et leurs compteurs ont évolué par les actions de jeu.

| Étape | Résultat observé |
|---|---|
| Nouvelle campagne | Arrivée dans la crypte au niveau 12. F2 fige l’action et fait passer le tampon de 432 à 1 665 pixels de large, puis le rétablit à 432. |
| Copie de la victoire R5 | Six sentinelles, niveau 12, 10 149 XP, 39 or, Lame sacrée et Brise-Serment équipé. B ouvre le [départ pour le lac](preuves/R6-Passage.png). |
| Lac de Nacre | Ysilde commence à 896 PV. [Victoire](preuves/R6-Bilan-Lac.png) avec Cœur du Lac au sol, identifiant vesper:32. |
| Voyage sans ramasser | Même identifiant dans le Jardin des Ronces. Orven commence à 1 206 PV. |
| Jardin des Ronces | [Victoire](preuves/R6-Bilan-Jardin.png) au niveau 13, 6 902 XP et 39 or. Dernier Solstice, identifiant vesper:48, rejoint Cœur du Lac dans les objets à récupérer. |
| Premier redémarrage | Les deux identifiants et leurs numéros de dépôt 28 et 45 sont présents, sans ennemi actif. Deux pressions sur G récupèrent les deux objets. Le compteur revient à zéro. |
| [Arsenal](preuves/R6-Arsenal.png) | Le passage à Dernier Solstice, arme à deux mains, range Brise-Serment et le bouclier. L’estimation passe de 160 à 354 dégâts/s et l’armure de 490 à 366. |
| Deuxième redémarrage | [Bilan](preuves/R6-Bilan-Final.png) au Jardin, victoire et niveau conservés, arme vesper:48 équipée, Cœur du Lac dans le sac, aucune relique à récupérer. La clé antérieure contient toujours la partie R5 au niveau 12. L’onglet Reliques affiche dix fiches et les bonnes provenances. |

Le HTML du ZIP a été servi à l’identique sur la boucle locale par Vite. Son empreinte SHA-256 est `7f73a0f43339213a10c3036e40329cded207fa5669f53b93aa0232cb5835a643`. La carte d’importation intégrée a fonctionné dans Chromium malgré un avertissement de résolution de Vite lors de sa propre analyse. Aucun incident de jeu n’a été relevé dans la console pendant le parcours final.

## Rendu et fluidité

Deux profils neufs, mêmes dimensions de fenêtre, même séquence d’entrée en campagne, aucun déplacement après le chargement. Sélection automatique du mode Économie. La comparaison porte sur les intervalles entre images 11 à 50 du compteur interne, avant tout bouclage, dans la crypte à 1 110 × 682 pixels.

| Version | Moyenne | Médiane | Cadence déduite de la moyenne |
|---|---:|---:|---:|
| R5 | 87,08 ms | 83,3 ms | 11,5 i/s |
| R6 livrée | 83,75 ms | 83,3 ms | 11,9 i/s |

La différence est faible et les essais intermédiaires ont montré une forte variabilité. Ces deux échantillons ne suffisent pas à établir un gain reproductible. Le rendu logiciel reste lent. Le profil Économie écarte les calculs liés aux accessoires invisibles et réduit les maillages pendant le combat. Les captures F2 en pause ont une définition supérieure au rendu en mouvement. Les [images du lac](preuves/R6-Ysilde.png) et du [jardin](preuves/R6-Orven.png) sont des captures de jeu.

## À vérifier sur ordinateur

- Mesurer la stabilité en combat prolongé sur GPU matériel, notamment en Élevé et Ultra. Vérifier les couleurs et les ombres de chaque arène.
- Vérifier le lancement direct depuis le disque sur un navigateur qui autorise les fichiers locaux. Le navigateur de contrôle limite cet accès.
- Rejouer depuis le début de la crypte jusqu’au troisième boss sur cette version. Le parcours des deux nouveaux gardiens a utilisé une victoire R5 existante.
- Essayer les autres tirages, la voie du champion, la défaite, le sac plein et l’ouverture puis l’adoption d’une copie JSON. La migration automatique depuis R5 a été vérifiée dans le même espace de stockage.
