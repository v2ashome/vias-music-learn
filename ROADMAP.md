# Prochaines étapes

Fonctions validées, pas encore développées. Chacune sera livrée seule, puis testée en vraie séance (instrument Test d'abord).

## Note pendant l'exercice (validée le 20/12/2026)

**Besoin.** Pendant un exercice, pouvoir écrire tout de suite un petit ressenti, sans attendre la fin de la séance. Exemple : « les premiers doigts posés, ça allait ; celui à 3 doigts, très compliqué, un doigt touchait toujours la corde d'à côté, j'ai passé plus de temps à placer mes doigts qu'à jouer ». La note est facultative.

**Solution retenue : le même texte que le débrief.**

- Sur l'écran de l'exercice, un champ « Note » replié par défaut, à ouvrir d'un geste, avec le bouton de dictée.
- Ce qui y est écrit est le texte de débrief de cet exercice (`exercices[i].texte`). À la fin, l'écran de débrief l'affiche déjà rempli : on le complète ou on le laisse tel quel.
- Rien ne change pour le prof : le texte arrive dans le champ `debrief` de l'exercice, comme aujourd'hui. Le format des données et `MANUEL-IA.md` restent les mêmes.

**À faire.**

- Champ sur `Exercice.svelte` relié au même texte ; dictée partagée avec l'écran de débrief.
- Indicateur discret quand une note existe (pour la retrouver en revenant sur l'exercice).
- Séance de l'instrument Test mise à jour pour l'essayer.
- Tests : le texte saisi pendant l'exercice se retrouve dans le débrief envoyé.
