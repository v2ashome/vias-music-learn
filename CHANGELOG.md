# Historique des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon [semver](https://semver.org/lang/fr/).

## Non publié

## 1.1.1 — 2026-12-19

### Ajouté

- Tests automatiques (Vitest) : débrief, dates et série, rendu Markdown (dont la sécurité), accès à GitHub, métronome, cohérence de `MANUEL-IA.md` avec le code.
- Vérification du code (ESLint) et mise en forme automatique (Prettier).
- Workflow « Vérifications » sur chaque pull request ; la mise en ligne n'a lieu que si les vérifications passent.
- `CONTRIBUTING.md`, modèle de pull request, `.editorconfig`, ce fichier.
- `MANUEL-IA.md` : manuel pour qu'une IA, sans connecteur, joue le rôle du prof.

### Modifié

- Le numéro de version affiché dans les réglages vient de `package.json`.
- Logique du débrief et des dates sortie dans `src/lib/debrief.js` et `src/lib/dates.js` (comportement inchangé).

## 1.1.0 — 2026-12-18

### Ajouté

- Métronome par exercice : éteint par défaut, préréglé par le prof, modifiable, tap tempo, motif rythmique affiché, tempo noté dans le débrief.
- Instrument de la séance affiché.

## 1.0.0 — 2026-12-18

### Ajouté

- Première version : séance du jour, ressenti, minuteur par exercice avec écran allumé, débrief texte ou dicté, questions de notes, envoi hors ligne différé, synchro avec le dépôt privé, reprise d'une séance sur un autre appareil, retour du prof, journal, thème sombre ou clair.
