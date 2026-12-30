# Vesper · Le refuge des Veilleurs

**R3** est un prototype de jeu de rôle et d’action en 3D. Dans la crypte, Aldren choisit sa voie, chasse un champion et forge son équipement avant d’affronter le Seigneur des cendres.

![Aldren à l’entrée de la crypte, en troisième personne et en qualité Ultra](preuves/Vesper-Ultra-Epaule.png)

[Code du jeu](travail/) · [Guide et commandes](LIRE-EN-PREMIER.md) · [Essais et limites](VERIFICATIONS.md) · [Rendu avec interface](preuves/Vesper-Ultra-HUD.png) · [Bilan après reprise](preuves/R3-Apres-Reprise.png)

## Jouer en local

Le dossier [travail](travail/) contient le projet Vite, les sources, les données et les versions de dépendances verrouillées. La commande `npm run dev` depuis ce dossier suppose que les dépendances sont déjà disponibles. Ouvrir l’adresse locale affichée par Vite.

| Action | Commande |
| --- | --- |
| Déplacement | ZQSD ou WASD |
| Frappe et Tourbillon | Clic gauche et clic droit |
| Compétences | 1 à 5 |
| Ramasser et ouvrir le sac | G et I |
| Refuge, contrats et forge | M |
| Archives | J |
| Passer le seuil ou consulter le bilan | B |
| Changer de perspective | C |
| Mode photo en troisième personne | F2 |

Le paramètre `?q=ultra&photo=1` ouvre la crypte en mode photo au premier lancement. Pour le rendu logiciel, utiliser `?q=eco`. La sauvegarde reste locale au profil du navigateur et à l’adresse utilisée, port compris.

## État de R3

Le parcours vérifié va de la crypte à la reprise après victoire avec un Traqueur. L’Ossuaire est une variante procédurale du donjon. Les 912 fiches du catalogue alimentent les gravures, les runes passives, les contrats et les sceaux. Les créatures partagent six familles de modèles animés.

Les captures Ultra proviennent du jeu en pause. Le parcours de combat a été testé en mode économique. La fluidité en Ultra sur carte graphique dédiée reste à évaluer.

Cette branche présente les fichiers de la livraison R3. Les mentions de préparation locale dans le [journal](REPRISE.md) et le [guide](LIRE-EN-PREMIER.md) décrivent la passe d’origine, antérieure au dépôt des sources sur GitHub. Le [correctif](DEPUIS-R2.patch) documente les changements déjà intégrés. Les [empreintes](SHA256-R3.txt) couvrent les 182 autres fichiers de la livraison d’origine.

## Crédits

Le jeu adapte [The Ninth Vigil](https://github.com/iamlukethedev/The-Ninth-Vigil/tree/d476c9ba4ac39cee16c7391aa9c9bcc76acf7aa8) de iamlukethedev, sous [licence MIT](travail/LICENSE). Les modifications de Vesper concernent notamment la caméra, les décors, les combats, les objets et la progression.

This work includes material taken from the System Reference Document 5.1 (“SRD 5.1”) by Wizards of the Coast LLC and available at https://dnd.wizards.com/resources/systems-reference-document. The SRD 5.1 is licensed under the Creative Commons Attribution 4.0 International License available at https://creativecommons.org/licenses/by/4.0/legalcode.

Les caractéristiques retenues du SRD 5.1 sont adaptées aux règles de Vesper. Voir les [fiches](travail/src/vesper/data/catalogue.json), les [objets magiques](travail/src/vesper/data/objets.json) et le [relevé des dépendances](PAQUETS.csv).
