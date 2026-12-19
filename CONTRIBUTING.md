# Contribuer à VIAS Music Learn

Projet personnel, ouvert en lecture. Les suggestions sont bienvenues sous forme d'_issue_.

## Principes

- **Aucune donnée personnelle dans ce dépôt.** Les séances, débriefs et bilans vivent dans un dépôt privé séparé. Aucune clé d'accès ne doit jamais apparaître dans le code, les tests ou l'historique.
- **Hors ligne d'abord.** Toute fonction doit marcher sans réseau ; la synchro rattrape au retour du réseau.
- **Un seul auteur par fichier de données** (voir le tableau du README) : l'appli n'écrit jamais un fichier du prof, et inversement.
- **Rien de payant** : ni service, ni dépendance, ni hébergement.
- **Petites versions** : un module à la fois, testé en vraie séance avant le suivant.

## Façon de travailler

1. Une branche par modification, puis une _pull request_ vers `main`.
2. La CI (« Vérifications ») doit passer : ESLint, Prettier, TypeScript, Vitest, build. En local : `npm run check`.
3. Toute logique hors affichage (calculs, formats, synchro) va dans `src/lib/` sous forme de fonctions pures, avec des tests dans `tests/`. Les nouveaux modules sont écrits en TypeScript ; les anciens `.js` sont convertis quand on les modifie.
4. Si le format des données change : mettre à jour `src/lib/types.ts`, le README, `MANUEL-IA.md` (des tests vérifient que ses exemples correspondent au code) et `Suivi/APPLI.md` du dépôt de suivi.
5. Ajouter une ligne dans `CHANGELOG.md` sous « Non publié ».

## Conventions

- Code, commentaires, messages de commit et interface en **français**.
- Mise en forme automatique par Prettier (`npm run format`) : guillemets simples, 120 colonnes, 2 espaces.
- Messages de commit à l'impératif, courts : « Ajoute le métronome par exercice ».
- Version au format `MAJEUR.MINEUR.CORRECTIF` ([semver](https://semver.org/lang/fr/)) dans `package.json`, affichée dans les réglages de l'appli :
  - MAJEUR : format de données incompatible ;
  - MINEUR : nouvelle fonction ;
  - CORRECTIF : correction ou outillage sans changement visible.

## Licence

Aucune licence pour l'instant : le code est consultable, mais tous droits réservés.
