# VIAS Music Learn

Appli web installable de suivi d'apprentissage d'un instrument (pensée d'abord pour la guitare), utilisable hors ligne. Projet personnel.

**Adresse de l'appli :** https://v2ashome.github.io/vias-music-learn/

## Ce que fait l'appli

- Affiche la séance du jour : exercices numérotés avec cordes, frettes, doigts, durée, objectif et tablature.
- Minuteur par exercice, écran maintenu allumé pendant la séance.
- Débrief exercice par exercice, en texte ou en dictée, puis questions de reconnaissance des notes.
- Fonctionne sans réseau : tout est gardé sur l'appareil, et le débrief part tout seul au retour de la connexion.
- Affiche le bilan du prof et le journal des séances.
- Plusieurs profils sur un même appareil (un dépôt privé par personne), plusieurs instruments par profil, chacun avec son suivi.
- Progression par instrument : séances, temps de pratique, série, notes justes, évolution des mesures et des tempos par exercice.
- Le prof peut être n'importe quelle IA, sans connecteur : l'appli copie pour elle tout le contexte et enregistre sa réponse dans le dépôt.
- Métronome par exercice, préréglé par le prof, et accordeur au micro.

## Pourquoi ce dépôt ne contient aucune donnée

Ce dépôt public ne contient que le code de l'appli. Les données de suivi sont dans un dépôt **privé** séparé.
Chaque appareil y accède avec sa propre clé d'accès GitHub, limitée à ce seul dépôt privé, et gardée uniquement sur l'appareil.
Ni la clé ni les données ne passent jamais par ce dépôt.

## Installer l'appli

1. Ouvrir l'adresse ci-dessus dans Chrome (Android) ou dans Chrome ou Edge (Windows, Linux).
2. Android : menu ⋮ › « Installer l'application ». PC : icône d'installation dans la barre d'adresse.
3. Au premier lancement, « Me guider pas à pas » : l'assistant aide à créer le compte GitHub, le dépôt privé et la clé d'accès (liens préremplis), puis relie l'appli. Si tout existe déjà : « J'ai déjà mon dépôt et ma clé ».

## Format des données (dépôt de suivi)

Un dossier `Suivi/` (modifiable dans les réglages) contient `profil.json` et un dossier par instrument.

| Fichier                                                          | Écrit par | Rôle                                                                    |
| ---------------------------------------------------------------- | --------- | ----------------------------------------------------------------------- |
| `Suivi/profil.json`                                              | l'appli   | Prénom et liste des instruments                                         |
| `Suivi/bibliotheque.json`                                        | le prof   | Bibliothèque de morceaux : passages, tablatures, tempo, réglages du son |
| `Suivi/bibliotheque/propositions/<date>-<titre>-<appareil>.json` | l'appli   | Morceau proposé par l'élève                                             |
| `Suivi/<instrument>/seance-prochaine.json`                       | le prof   | Séance à jouer : exercices et questions                                 |
| `Suivi/<instrument>/debriefs/<date>-<séance>-<appareil>.json`    | l'appli   | Un fichier par séance jouée                                             |
| `Suivi/<instrument>/retours/<date>-<séance>.md`                  | le prof   | Bilan de la séance                                                      |
| `Suivi/<instrument>/journal.md`, `etat-actuel.md`                | le prof   | Journal et état du suivi                                                |
| `Suivi/<instrument>/en-cours.json`                               | l'appli   | Séance commencée, pour la reprendre sur un autre appareil               |
| `Suivi/<instrument>/quiz/<date>-<heure>-<appareil>.json`         | l'appli   | Une partie du quiz du manche, avec chaque réponse                       |

Le prof écrit directement dans le dépôt, ou passe par le copier/coller de l'appli, qui écrit ses fichiers pour lui.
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
npm run typecheck # vérification des types (TypeScript, svelte-check)
npm run format   # mise en forme (Prettier)
npm run check    # tout ce que vérifie la CI : lint, forme, types, tests, build
```

Svelte 5, TypeScript (progressivement : nouveaux modules en `.ts`), Vite, vite-plugin-pwa. Chaque modification passe par une pull request vérifiée automatiquement (workflow « Vérifications »), puis la mise en ligne sur GitHub Pages se fait à chaque modification de `main`, seulement si les vérifications passent.
Voir [ROADMAP.md](ROADMAP.md) pour les prochaines étapes, [CONTRIBUTING.md](CONTRIBUTING.md) pour les conventions et [CHANGELOG.md](CHANGELOG.md) pour l'historique des versions.
