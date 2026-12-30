# Armes, pouvoirs et créatures de Vesper

**Décision.** Le prototype embarque un [catalogue local](../public/catalogue.json) de **673 fiches** extraites directement du [SRD 5.1, édition CC BY 4.0](https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1.pdf). La licence autorise les adaptations et l’usage commercial avec attribution. Cette source unique permet de vérifier chaque statistique à la page indiquée et de lancer le jeu sans contacter un service tiers.

Le catalogue contient **37 armes, 319 sorts et 317 profils de créatures**. Ce sont des références de jeu de rôle sur table. La version jouable adapte six armes, trois pouvoirs et trois profils d’adversaires au combat en temps réel. Les modèles 3D, les effets, les noms français et l’équilibrage relèvent du projet.

## Comparatif des dépôts GitHub

Les liens ciblent les révisions examinées. Les chiffres comptent les fiches présentes dans les fichiers indiqués. Des variantes peuvent avoir des identifiants distincts.

| Source | Contenu vérifié | Utilisation recommandée et conditions |
| --- | --- | --- |
| [Flare, campagne Empyrean](https://github.com/flareteam/flare-game/tree/86e46ac1dd408b2dd5333d68073923e098e8bb3f/mods/empyrean_campaign) | 557 identifiants d’objets, dont 3 de test. 73 objets utilisent directement un modèle d’arme, dont 27 de mêlée, 24 à distance et 22 magiques. L’arbre comprend 39 emplacements répartis sur 3 voies, 37 talents distincts et 132 améliorations. | La meilleure référence pour concevoir le butin, les prérequis et les arbres d’un *hack and slash*. Le jeu est en 2D. Ses [données et illustrations](https://github.com/flareteam/flare-game/blob/86e46ac1dd408b2dd5333d68073923e098e8bb3f/README.md#copyright-and-license) sont sous CC BY-SA 3.0 ou ultérieure. La diffusion d’adaptations impose l’attribution et le partage dans les mêmes conditions. Le moteur relève de la GPL 3 ou ultérieure. |
| [5e-bits, données françaises 2014](https://github.com/5e-bits/5e-srd-api/tree/9fcc02e9d6e499de871b3208bb07f33f5198e962/packages/5e-database/src/2014/fr-FR) | 237 équipements dont 37 armes, 362 objets magiques, 319 sorts, 334 créatures avec variantes. | Utile pour comparer la terminologie française. Le [dépôt historique](https://github.com/5e-bits/5e-database) est archivé. L’[API est sous MIT](https://github.com/5e-bits/5e-srd-api/blob/9fcc02e9d6e499de871b3208bb07f33f5198e962/LICENSE.md). La [FAQ de cette édition](https://github.com/5e-bits/5e-srd-api/blob/9fcc02e9d6e499de871b3208bb07f33f5198e962/apps/docs/versioned_docs/version-2014/faq.md) renvoie à l’OGL pour les données. Vérifier séparément les droits des traductions avant import. |
| [Open5e v2, corpus SRD 2024](https://github.com/open5e/open5e-api/tree/50dbe59810ddfeed79b74ee8b434f57202f09ef5/data/v2/wizards-of-the-coast/srd-2024) | 38 armes, 339 sorts et 331 créatures dans ce seul corpus. | Bon candidat pour une extension. Le champ `licenses` de `Document.json` indique CC BY 4.0 pour le SRD 5.2. Les autres livres ont leurs propres licences. La [licence du logiciel](https://github.com/open5e/open5e-api/blob/50dbe59810ddfeed79b74ee8b434f57202f09ef5/LICENSE.md) exclut les illustrations et les contenus SRD tiers. |

Le comptage de Flare suit les directives `INCLUDE items/categories/…` de `items/items.txt` et les sections `[power]` et `[upgrade]` de `powers/trees/default.txt`. Les armes comptées incluent directement un fichier de `items/base/weapons/`, hors munitions. Le talent 238 apparaît dans les trois voies. Les autres volumes proviennent des identifiants distincts dans les tableaux JSON. Aucun fichier de ces dépôts n’est redistribué ici.

Le contrôle croisé explique le choix de la source officielle. Par exemple, le profil *Cult Fanatic* dispose de 33 points de vie à la page 398 du SRD et de 22 dans le fichier anglais 2014 de 5e-bits. Le catalogue conserve la valeur imprimée. Les profils à plusieurs formes comme le vampire occupent une seule fiche officielle.

## Trois autres jeux à étudier

Ces projets donnent des exemples de conception pour les prochains combats. Leurs fichiers ne font pas partie de Vesper.

### Veloren — attaques en temps réel et butin

Le [répertoire de données](https://github.com/veloren/veloren/tree/4acea7df9376ddce08b64bffa5fe93857fbcfaab/assets/common) contient **1 312 fichiers d’objets, 612 de capacités et 245 de tables de butin**. Ce décompte des fichiers `.ron` sous `items`, `abilities` et `loot_tables` inclut les variantes, les outils de test et les manifestes. Le dossier des capacités à l’épée compte à lui seul 81 fichiers.

Pour Vesper, l’[enchaînement de frappes](https://github.com/veloren/veloren/blob/4acea7df9376ddce08b64bffa5fe93857fbcfaab/assets/common/abilities/sword/agile_cascade.ron) fournit un exemple de réglage indépendant de la préparation, de l’impact et de la récupération. Le [manifeste des capacités](https://github.com/veloren/veloren/blob/4acea7df9376ddce08b64bffa5fe93857fbcfaab/assets/common/abilities/ability_set_manifest.ron) montre comment une posture modifie les attaques d’une même arme.

Le projet annonce la [GPL 3](https://github.com/veloren/veloren/blob/4acea7df9376ddce08b64bffa5fe93857fbcfaab/LICENSE). Aucune autorisation plus permissive n’a été relevée dans les définitions de combat consultées. Les [crédits des ressources](https://github.com/veloren/veloren/blob/4acea7df9376ddce08b64bffa5fe93857fbcfaab/assets/credits.ron) signalent plusieurs licences, dont certaines avec restriction commerciale et exceptions. Vérifier chaque ressource avant toute réutilisation.

### Cataclysm, extension Magiclysm — portée et géométrie des sorts

Dans les [56 fichiers JSON de sorts](https://github.com/CleverRaven/Cataclysm-DDA/tree/34918d8e687e95e2fa1cd5535060bf4e50f85f82/data/mods/Magiclysm/Spells), **691 identifiants distincts** portent le type `SPELL`, hors trois modèles abstraits. Le total inclut des effets techniques, des attaques de monstres et des essais. Les champs de forme indiquent explicitement 34 cônes et 33 lignes. Les [sorts élémentaires](https://github.com/CleverRaven/Cataclysm-DDA/blob/34918d8e687e95e2fa1cd5535060bf4e50f85f82/data/mods/Magiclysm/Spells/kelvinist.json) illustrent les liens entre niveau, coût, portée et dégâts. Les durées nécessitent un nouvel équilibrage pour passer du tour par tour au temps réel.

Le [projet](https://github.com/CleverRaven/Cataclysm-DDA/blob/34918d8e687e95e2fa1cd5535060bf4e50f85f82/README.md) place son code et son contenu sous CC BY-SA 3.0, sous réserve des licences particulières signalées. La diffusion de données adaptées implique de citer les auteurs et de conserver les conditions de partage.

### Dungeon Crawl Stone Soup — artefacts et synergies

Les [154 artefacts](https://github.com/crawl/crawl/blob/ffa683e41b31a200328a4102789a6a99d3475f15/crawl-ref/source/art-data.txt) comprennent **71 armes, 66 pièces d’armure et 17 bijoux**, après exclusion des deux entrées fictives. Les [425 définitions de sorts](https://github.com/crawl/crawl/blob/ffa683e41b31a200328a4102789a6a99d3475f15/crawl-ref/source/spl-data.h) excluent `SPELL_NO_SPELL` et les anciennes entrées `AXED_SPELL`. Certains effets appartiennent aux monstres. Une partie des comportements spéciaux dépend de fonctions C++.

Le [dépôt](https://github.com/crawl/crawl/blob/ffa683e41b31a200328a4102789a6a99d3475f15/LICENSE) est sous GPL 2 ou ultérieure, avec des exceptions. La mention de domaine public ou de CC0 pour la plupart des tuiles graphiques ne s’étend pas aux tables d’artefacts et de sorts. Pour Vesper, une piste consiste à créer un effet distinctif pour chaque arme légendaire et à mesurer son impact sur les groupes d’ennemis.

## Deux collections 3D pour une prochaine zone

Les deux collections de Kay Lousberg ci-dessous sont sous CC0. L’utilisation commerciale est autorisée, le crédit est facultatif. Les chiffres proviennent des fichiers du dépôt et excluent les éditions payantes. Une couleur différente peut correspondre à un fichier distinct.

- [KayKit Dungeon Remastered](https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/tree/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/addons/kaykit_dungeon_remastered/Assets/gltf) contient **203 fichiers GLB**, dont des coffres, des passages et des torches. [Licence du décor](https://github.com/KayKit-Game-Assets/KayKit-Dungeon-Remastered-1.0/blob/b0ca9bd96a8072ab36a3a5464f00ed1e06a16d07/LICENSE.txt).
- [KayKit Skeletons](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/tree/15b62b9bad122f72926c10fb14d622c73819fa54/addons/kaykit_character_pack_skeletons) contient **4 personnages animés en GLB et 13 accessoires en glTF**, dont des boucliers, une arbalète et un carquois. [Licence des personnages et accessoires](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Skeletons-1.0/blob/15b62b9bad122f72926c10fb14d622c73819fa54/LICENSE.txt).

**Prochain essai recommandé.** Construire une salle de crypte avec un coffre et un arbalétrier. Harmoniser les matières de ces modèles stylisés avec la pierre et l’acier de Vesper, vérifier la lisibilité de l’attaque à la troisième personne et comparer la fréquence d’images avant d’étendre la zone.

## Reproduire et étendre l’import

Le jeu inclut déjà l’index. Pour le reconstruire, utiliser Python 3 et la commande `pdftohtml` de Poppler. L’import a été testé avec Python 3.12 et Poppler 25.03.0.

```sh
python3 scripts/catalogue.py --check
python3 scripts/catalogue.py
```

La première commande compare le résultat au fichier livré, la seconde le régénère. On peut ajouter `--pdf chemin/vers/SRD_CC_v5.1.pdf` pour travailler hors ligne. L’[importeur](../scripts/catalogue.py) vérifie l’empreinte SHA-256 du PDF, les volumes et l’unicité des identifiants avant toute écriture.

Chaque entrée porte un identifiant stable, le nom anglais et la page source. Les armes conservent les dés, le type et la moyenne des dégâts de base. Les sorts indiquent leur école et leur niveau. Les créatures indiquent leur vie et leur indice de dangerosité. Les descriptions narratives et les illustrations sont exclues. Pour ajouter une arme jouable, associer son identifiant à un modèle, une cadence et un nom dans [les règles](../src/rules.js), puis contrôler le résultat avec `npm test`.

## Mention à conserver dans les crédits

> This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Modifications apportées au SRD 5.1 pour ce projet — sélection de caractéristiques, ajout d’identifiants, calcul des dégâts moyens et adaptation au combat en temps réel.
