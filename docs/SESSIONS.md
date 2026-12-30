# Quatre sessions Codex pour Vesper

Ouvrez vous-même quatre conversations. Donnez à chacune **la même version des sources** et copiez le bloc correspondant. Chaque consigne propose un responsable et trois agents si la session le permet. Les sessions peuvent avancer en parallèle dans quatre dossiers distincts.

Joignez le ZIP des sources aux quatre conversations. Si vous partez d’un projet Git, relevez la révision avec `git rev-parse HEAD`. Vérifiez que tous les fichiers à transmettre y sont enregistrés, puis exécutez `git archive --format=zip --output=../Vesper-sources.zip HEAD`. Aucun dépôt distant n’est nécessaire.

## 1. Décors, lumière et prochaine zone

```text
Travaille en français sur Vesper. Utilise une copie séparée des sources fournies. Lis docs/SESSIONS.md, crée la branche locale vesper/crypte et lance exactement trois agents. Chacun modifie uniquement ses fichiers.
Responsable (toi) — src/world.js. Intègre une crypte latérale accessible depuis la Cour des Veilleurs et raccorde l’éclairage.
Agent 1 — src/terrain.js et tests/terrain.test.js. Définis les limites, les obstacles et le sol de la crypte.
Agent 2 — src/lighting.js à créer. Éclaire l’entrée et l’intérieur en préservant la visibilité des ennemis.
Agent 3 — src/map.js. Affiche la nouvelle salle et sa jonction sur la carte.
Accordez-vous sur les coordonnées avant de coder. Vérifie l’aller-retour, les collisions et l’accès au boss. Livre deux captures au même angle avant et après. Suis la recette commune et rends crypte.patch. Ne publie rien.
```

## 2. Personnages et animations

```text
Travaille en français sur Vesper. Utilise une copie séparée des sources fournies. Lis docs/SESSIONS.md, crée la branche locale vesper/gestes et lance exactement trois agents. Chacun modifie uniquement ses fichiers.
Responsable (toi) — src/hero.js. Améliore les appuis, les transitions entre les trois frappes et le maniement des trois familles d’armes.
Agent 1 — src/foes.js. Rends les préparations d’attaque des trois adversaires reconnaissables à distance.
Agent 2 — src/cape.js à créer. Anime le tissu selon la vitesse et l’esquive. Conviens avec le responsable de la fonction à appeler.
Agent 3 — scripts/animations.mjs à créer. Capture dans Chromium la course, les frappes et la roulade.
Conserve les interfaces et le moment des impacts. Vérifie au ralenti les pieds, les mains et la cape. Livre une courte séquence commentée, les résultats de la recette commune et gestes.patch. Ne publie rien.
```

## 3. Combat, butin et progression

```text
Travaille en français sur Vesper. Utilise une copie séparée des sources fournies. Lis docs/SESSIONS.md, crée la branche locale vesper/butin et lance exactement trois agents. Chacun modifie uniquement ses fichiers.
Responsable (toi) — src/game.js et tests/game.test.js. Intègre un effet propre à chaque famille d’armes légendaires et vérifie sa conservation lors du passage au cycle suivant.
Agent 1 — src/rules.js et tests/rules.test.js. Définis les effets, leurs limites et la progression des dégâts.
Agent 2 — src/ai.js et tests/ai.test.js. Ajuste les délais d’attaque pour laisser une fenêtre d’esquive.
Agent 3 — src/inventory.js et src/inventory.css. Explique l’effet et compare le butin à l’arme équipée.
Fixez ensemble les champs des effets. Testez les six armes, les quatre raretés, la défaite et deux cycles victorieux. Livre les résultats, la recette commune et butin.patch. Ne publie rien.
```

## 4. Performances et tests

```text
Travaille en français sur Vesper. Utilise une copie séparée des sources fournies. Lis docs/SESSIONS.md, crée la branche locale vesper/fluidite et lance exactement trois agents. Chacun modifie uniquement ses fichiers.
Responsable (toi) — src/main.js. Repère les ralentissements mesurés et ajuste la résolution de rendu sans modifier la vitesse de simulation.
Agent 1 — src/pipeline.js. Réduis le coût des effets lumineux et des changements de qualité.
Agent 2 — scripts/profil.mjs à créer. Mesure la durée médiane et le 95e centile des images sur le même parcours avant et après, pour les trois qualités.
Agent 3 — complète scripts/smoke.mjs et crée scripts/verification-hors-ligne.mjs. Teste les menus, le combat, la relance et le HTML autonome sans réseau.
Précise le matériel ou le rendu logiciel, les résolutions et les limites de mesure. Garde les optimisations vérifiables sans régression visuelle. Livre les mesures, la recette commune et fluidite.patch. Ne publie rien.
```

## Recette commune et retour des fichiers

1. Si le ZIP est fourni, extraire son contenu dans un dossier vide. Sans historique Git, initialiser un dépôt local et enregistrer les sources intactes comme premier commit. Relever le commit de départ, puis créer la branche du bloc choisi. Le responsable coordonne les interfaces et effectue les intégrations dans ses fichiers.
2. Exécuter `npm ci`, `npm test`, `npm run build` et `node scripts/offline.mjs dist dist/Vesper.html`. Lancer `npm run preview -- --port 4173 --strictPort`, puis dans un autre terminal `GAME_URL=http://localhost:4173/ node scripts/smoke.mjs`. Utiliser un port libre différent par session si la machine est partagée.
3. Enregistrer localement les changements du lot, nouveaux fichiers compris. Produire le correctif avec `git diff --binary COMMIT_DE_DEPART HEAD > ../LOT.patch` en remplaçant les deux paramètres. Renvoyer le correctif, la référence du ZIP ou du commit initial, les fichiers modifiés, les preuves de test et les limites observées.

**Intégration.** Dans une cinquième copie du projet initial, vérifier chaque correctif avec `git apply --check LOT.patch`, puis l’appliquer avec `git apply LOT.patch`. Intégrer les lots un par un dans l’ordre ci-dessus. Relancer la recette commune sur l’ensemble et générer le HTML jouable final.
