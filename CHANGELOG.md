# Historique des versions

Format inspiré de [Keep a Changelog](https://keepachangelog.com/fr/1.1.0/), versions selon [semver](https://semver.org/lang/fr/).

## Non publié

## 2.10.0 — 2026-12-29

### Modifié

- Nouvel écran d'exercice, pensé pour un téléphone : tout tient sur un écran. Un manche dessiné montre les doigts qui se déplacent d'étape en étape (accords, riff, araignée), avec la barre des étapes dessous ; une seule phrase dit quoi faire ; le détail (consigne, tablature, objectif, cordes, cases, doigts) est rangé derrière « Un doute ? ».
- Le chrono part tout seul à l'ouverture de l'exercice et compte sans jamais couper (« environ 3 min »). Toucher le chrono le met en pause. Il s'arrête quand tu quittes l'exercice ; le temps joué et les passages vont dans le débrief comme avant.
- La note, la dictée et l'enregistrement sont regroupés dans « Noter, s'enregistrer ». Le métronome n'apparaît que si le prof l'a préréglé.
- Format de séance : nouveaux champs facultatifs par exercice `action` (une phrase), `doute` (le détail) et `manche` (étapes, doigts, cordes muettes, corde seule, cases, durée d'une étape), vérifiés par l'appli. Les séances de l'ancien format s'affichent toujours (consigne en grand, tablature à la place du manche).
- MANUEL-IA (section 4.3, principes, vérifications) et message pour l'IA : décrivent ces champs et la règle « une seule chose chronométrée par exercice ».

## 2.9.1 — 2026-12-27

### Ajouté

- Bibliothèque : quand un morceau a une fiche par instrument (même titre et même artiste, par exemple une version folk et une version électrique), la fiche propose un bouton « Autre version ».
- MANUEL-IA : une fiche par instrument quand le jeu diffère selon la guitare.

## 2.9.0 — 2026-12-27

### Ajouté

- Bibliothèque de morceaux (accueil › « Bibliothèque de morceaux »), commune aux instruments du profil. Les morceaux sont rangés par statut (en cours, à apprendre, acquis). Chaque fiche donne les passages travaillés avec leur tablature et leur consigne, la tonalité, l'accordage, le tempo, la source vérifiée et les réglages exacts du son (appareil, mémoire, type d'ampli, réglages, effets), plus un métronome réglable au tempo d'un passage.
- « Proposer un morceau » : titre, artiste, lien ou tablature, ce que tu veux travailler (avec dictée). La proposition part dans le suivi (`Suivi/bibliotheque/propositions/`) et reste « en attente du prof » jusqu'à sa réponse.
- Copier/coller avec l'IA : le message contient la bibliothèque et les propositions en attente. La réponse peut contenir un bloc `=== BIBLIOTHEQUE ===` (fichier complet, vérifié avant enregistrement) qui remplace `Suivi/bibliotheque.json`.
- MANUEL-IA section 4.7, README, AGENTS.md et APPLI.md : formats de la bibliothèque et des propositions.

## 2.8.0 — 2026-12-27

### Ajouté

- Enregistrement audio pour se réécouter. Pendant un exercice, le bloc « S'enregistrer et se réécouter » enregistre au micro (son de l'instrument gardé tel quel, sans filtre de voix), avec chrono et indicateur de niveau, arrêt seul au bout de 10 minutes. Les prises de l'exercice s'affichent dessous : écouter, partager ou télécharger, supprimer.
- Écran « Mes enregistrements » (accueil) : toutes les prises, rangées par séance, plus un enregistrement libre hors séance, et la place utilisée (environ 0,7 Mo par minute).
- Les enregistrements restent sur l'appareil : ils ne sont pas envoyés au dépôt de suivi.

## 2.7.0 — 2026-12-22

### Ajouté

- Les parties du quiz du manche partent dans le suivi : un fichier par partie dans `Suivi/<instrument>/quiz/`, avec le score et chaque réponse (corde, case, note attendue, réponse donnée). Une partie arrêtée en cours est envoyée aussi, avec les questions répondues. Hors ligne, elle part au retour du réseau.
- Le message « Avec ton IA » contient le résumé des parties jouées depuis le dernier bilan (erreurs détaillées, notes ratées le plus souvent), pour que le prof cible les notes qui résistent.
- MANUEL-IA (section 4.5), README : format du fichier de quiz.

## 2.6.0 — 2026-12-22

### Ajouté

- Quiz des notes sur un manche dessiné (accueil › « Quiz des notes sur le manche »). Deux exercices : « Quelle note ? » (un point sur le manche, choisir la note) et « Où est la note ? » (toucher la bonne case sur la corde indiquée ; case 0 et case 12 acceptées toutes les deux). Réglages : cases 0 à 3, 5, 7 ou 12, notes naturelles ou avec dièses, cordes au choix ; ils sont retenus d'une partie à l'autre. Parties de 10 questions, cordes variées. À chaque erreur, le comptage depuis la corde à vide est détaillé, avec un rappel quand on passe Mi → Fa ou Si → Do (pas de dièse entre les deux). En fin de partie : score, liste « À revoir » et « Refaire mes erreurs ». Les résultats restent sur l'appareil.

## 2.5.0 — 2026-12-22

### Ajouté

- Assistant de mise en route au premier lancement (« Me guider pas à pas »), en 4 étapes : compte GitHub, dépôt privé, clé d'accès, liaison. Les boutons ouvrent GitHub avec le nom du dépôt et la visibilité privée, puis le nom, la durée (1 an) et le droit d'écriture de la clé déjà remplis. L'appli retient l'étape en cours quand on part sur GitHub (jamais la clé). Ensuite, création du profil.

### Modifié

- Réglages : un exemple et une ligne d'aide sous chaque champ. Coller le lien du dépôt (https://github.com/compte/depot) dans « Compte GitHub » ou « Dépôt » remplit les deux champs.
- Messages d'erreur qui disent quoi corriger : adresse e-mail à la place du nom d'utilisateur, clé incomplète ou qui n'en est pas une, clé refusée ou expirée, dépôt introuvable ou clé sans accès à ce dépôt, clé sans droit d'écriture, dépôt vide.
- Un dépôt tout juste créé et encore vide se lit sans erreur.

## 2.4.0 — 2026-12-22

### Ajouté

- Accordeur micro : bouton note de musique en haut de l'appli, accessible depuis n'importe quel écran, même en séance (« Retour » ramène où l'on était). Note détectée en français, aiguille en cents (zone verte à ±5 cents), conseil « resserre / desserre », fréquence en Hz (La = 440 Hz). Guitare en accordage standard : corde reconnue automatiquement, ou visée à la main. Détection YIN testée sur des sons synthétiques (moins de 2 cents d'erreur).

### Modifié

- En-tête : sur un écran étroit, le logo n'affiche que « VIAS » pour laisser la place au voyant de synchro.

## 2.3.1 — 2026-12-22

### Corrigé

- Temps de pratique : la durée d'une séance comptait depuis le bouton Commencer, même si la séance avait été ouverte des jours plus tôt (R1 : 4 437 minutes au lieu d'environ 25). Elle compte maintenant depuis le premier exercice lancé ; si la séance a été interrompue (plus de 3 h d'écart avec le temps chronométré), elle vaut le temps chronométré.
- Écran Progrès : le temps de pratique additionne le temps chronométré des exercices, ce qui corrige aussi les séances déjà envoyées, sans toucher à leurs fichiers.

## 2.3.0 — 2026-12-21

### Ajouté

- Note pendant l'exercice : un champ « Note sur cet exercice » (repliable, avec dictée) sous le minuteur. C'est le même texte que le débrief de l'exercice : il apparaît déjà rempli à la fin, à compléter ou non. Un point orange signale une note remplie. Format des données inchangé.

## 2.2.0 — 2026-12-19

### Ajouté

- Choisir un exercice : toucher un exercice sur l'accueil démarre la séance (après le ressenti) ou la reprend directement à cet exercice. Pendant la séance, un menu en haut de l'exercice permet de sauter à n'importe quel autre.
- Refaire un exercice : chaque lancement depuis le début compte un passage (« 2e passage » affiché). Le débrief transmet `passages` par exercice (0 = sauté, 2 = refait) ; la progression compte les passages.

## 2.1.0 — 2026-12-19

### Ajouté

- Mises à jour : au lancement ou au retour sur l'appli, si une nouvelle version est prête et qu'aucune séance n'est en cours, l'appli redémarre seule. Sinon, un bandeau « Nouvelle version prête » propose de redémarrer. Jamais de rechargement pendant une séance. Vérification aussi toutes les 30 minutes.

### Corrigé

- Accueil en portrait : le texte du bouton orange (« Reprendre », « Commencer ») n'est plus coupé. Journal, Progrès et Réglages deviennent des boutons icône + libellé, plus compacts.

## 2.0.0 — 2026-12-19

Nouveau format du dépôt de suivi (incompatible avec la 1.x) : un dossier par instrument.

### Ajouté

- Profils : plusieurs personnes sur un même appareil, chacune avec son dépôt privé et sa clé.
- Instruments : un suivi séparé par instrument (`Suivi/<instrument>/`), liste dans `Suivi/profil.json`. Création du profil et ajout d'un instrument depuis l'appli.
- Écran « Progression » par instrument : séances, temps de pratique, série, notes justes, douleurs signalées, évolution des mesures et des tempos de chaque exercice.
- Écran « Avec ton IA » : copie un message complet pour n'importe quelle IA (état du suivi, journal, séance, débriefs à commenter, dernier bilan, consignes) et enregistre sa réponse (bilan, séance, état, journal) après vérification.
- Vérification des séances reçues (champs obligatoires, métronome, questions) avant affichage.
- TypeScript progressif, vérification des types dans la CI.

### Modifié

- La configuration 1.x devient automatiquement le premier profil ; une séance commencée est conservée.
- `MANUEL-IA.md` : nouveaux chemins, profil, mise en place par l'appli, mode copier/coller.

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
