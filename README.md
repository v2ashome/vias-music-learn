# VIAS Music Learn

Appli web installable de suivi d'apprentissage de la guitare, utilisable hors ligne. Projet personnel.

**Adresse de l'appli :** https://v2ashome.github.io/vias-music-learn/

## Ce que fait l'appli

- Affiche la séance du jour : exercices numérotés avec cordes, frettes, doigts, durée, objectif et tablature.
- Minuteur par exercice, écran maintenu allumé pendant la séance.
- Débrief exercice par exercice, en texte ou en dictée, puis questions de reconnaissance des notes.
- Fonctionne sans réseau : tout est gardé sur l'appareil, et le débrief part tout seul au retour de la connexion.
- Affiche le bilan du prof et le journal des séances.

## Pourquoi ce dépôt ne contient aucune donnée

Ce dépôt public ne contient que le code de l'appli. Les données de suivi sont dans un dépôt **privé** séparé.
Chaque appareil y accède avec sa propre clé d'accès GitHub, limitée à ce seul dépôt privé, et gardée uniquement sur l'appareil.
Ni la clé ni les données ne passent jamais par ce dépôt.

## Installer l'appli

1. Ouvrir l'adresse ci-dessus dans Chrome (Android) ou dans Chrome ou Edge (Windows, Linux).
2. Android : menu ⋮ › « Installer l'application ». PC : icône d'installation dans la barre d'adresse.
3. Au premier lancement, ouvrir les réglages, coller la clé d'accès au dépôt de suivi, puis « Relier et synchroniser ».

## Format des données (dépôt de suivi)

| Fichier                                          | Écrit par | Rôle                                                      |
| ------------------------------------------------ | --------- | --------------------------------------------------------- |
| `Suivi/seance-prochaine.json`                    | le prof   | Séance à jouer : exercices et questions                   |
| `Suivi/debriefs/<date>-<séance>-<appareil>.json` | l'appli   | Un fichier par séance jouée                               |
| `Suivi/retours/<date>-<séance>.md`               | le prof   | Bilan de la séance                                        |
| `Suivi/journal.md`, `Suivi/etat-actuel.md`       | le prof   | Journal et état du suivi                                  |
| `Suivi/en-cours.json`                            | l'appli   | Séance commencée, pour la reprendre sur un autre appareil |

Chaque fichier n'a qu'un seul auteur : aucun conflit de synchronisation possible en usage normal.

## Manuel pour l'assistant IA (le prof)

[MANUEL-IA.md](MANUEL-IA.md) explique à n'importe quelle IA (Claude, ChatGPT, Gemini…), sans connecteur, comment guider la mise en place du suivi puis jouer le rôle du prof : lire les débriefs, écrire les bilans et préparer la séance suivante.
Il suffit de lui donner cette adresse : https://github.com/v2ashome/vias-music-learn/blob/main/MANUEL-IA.md
(version texte brut : https://raw.githubusercontent.com/v2ashome/vias-music-learn/main/MANUEL-IA.md)

## Développement

```bash
npm ci
npm run dev      # serveur local
npm test         # tests automatiques (Vitest)
npm run lint     # vérification du code (ESLint)
npm run format   # mise en forme (Prettier)
npm run check    # tout ce que vérifie la CI : lint, forme, tests, build
```

Svelte 5, Vite, vite-plugin-pwa. Chaque modification passe par une pull request vérifiée automatiquement (workflow « Vérifications »), puis la mise en ligne sur GitHub Pages se fait à chaque modification de `main`, seulement si les vérifications passent.
Voir [CONTRIBUTING.md](CONTRIBUTING.md) pour les conventions et [CHANGELOG.md](CHANGELOG.md) pour l'historique des versions.
