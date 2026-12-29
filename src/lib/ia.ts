// Copier/coller avec n'importe quelle IA : message à copier, lecture de la réponse.
import { checkSeance } from './validate.ts';
import { checkBibliotheque } from './bibliotheque.ts';
import type { Bibliotheque, Debrief, PropositionMorceau, Seance } from './types.ts';

export const MANUEL_URL = 'https://raw.githubusercontent.com/v2ashome/vias-music-learn/main/MANUEL-IA.md';

export const SECTIONS = ['BILAN', 'SEANCE', 'ETAT', 'JOURNAL', 'BIBLIOTHEQUE'] as const;
export type Section = (typeof SECTIONS)[number];

export interface Contexte {
  nom: string;
  instrument: string;
  etatMd: string;
  journalMd: string;
  seance: Seance | null;
  /** Débriefs pas encore commentés par le prof, du plus ancien au plus récent. */
  debriefs: Debrief[];
  dernierBilan: string;
  /** Résumé des parties du quiz du manche depuis le dernier bilan (voir resumeQuiz). */
  quiz?: string;
  /** Bibliothèque de morceaux actuelle, et propositions de l'élève sans réponse. */
  bibliotheque?: Bibliotheque | null;
  propositions?: { nom: string; p: PropositionMorceau }[];
}

// Les contenus collés peuvent eux-mêmes contenir des blocs ``` (tablatures) : on les entoure de ````.
const bloc = (lang: string, texte: string) => `\`\`\`\`${lang}\n${texte.trimEnd()}\n\`\`\`\`\n`;

/** Fin du journal seulement : les dernières entrées suffisent à l'IA et allègent le message. */
function finJournal(md: string, n = 6): string {
  const lignes = md.trimEnd().split('\n');
  const entrees = lignes.map((l, i) => (/^\s*[-*]\s+\*\*/.test(l) ? i : -1)).filter((i) => i >= 0);
  if (entrees.length <= n) return md.trimEnd();
  return '[…]\n' + lignes.slice(entrees[entrees.length - n]).join('\n');
}

export function buildPrompt(c: Contexte): string {
  const premier = !c.etatMd.trim();
  const p: string[] = [];
  p.push(
    `Tu es le professeur de ${c.instrument} de ${c.nom || "l'élève"}. Ce message vient de l'appli VIAS Music Learn.`,
    `Le manuel complet est ici : ${MANUEL_URL} (lis-le si tu peux ouvrir les liens ; l'essentiel est rappelé ci-dessous).`,
    '',
    '## Ce que je te demande',
  );
  if (premier) {
    p.push(
      "C'est notre premier contact : il n'y a pas encore de suivi. Fais d'abord connaissance (niveau, matériel, objectifs, rythme, contraintes physiques, ton de prof souhaité), quelques questions à la fois.",
      "Quand tu as assez d'éléments, écris l'état du suivi, la première entrée du journal et la première séance, avec les blocs ETAT, JOURNAL et SEANCE ci-dessous (pas de BILAN).",
    );
  } else {
    p.push(
      c.debriefs.length
        ? '1. Fais le bilan du ou des débriefs ci-dessous : traite chaque point, un par un. Si un point est flou, pose tes questions avant de produire les blocs.'
        : "1. Il n'y a pas de nouveau débrief : n'écris pas de BILAN, sauf si je te donne des nouvelles autrement.",
      '2. Prépare la séance suivante, avec un nouvel id.',
      "3. Mets à jour l'état du suivi (fichier complet) et ajoute une entrée au journal.",
    );
  }
  p.push(
    '',
    "## Format de ta réponse (important : l'appli la lit automatiquement)",
    'Mets chaque livrable entre ces lignes repères, seules sur leur ligne, exactement comme ceci :',
    '',
    '=== BILAN ===',
    "(ton bilan en Markdown, que je lirai dans l'appli)",
    '=== SEANCE ===',
    '(la séance suivante en JSON valide, format ci-dessous)',
    '=== ETAT ===',
    '(le fichier etat-actuel.md complet, mis à jour)',
    '=== JOURNAL ===',
    '(uniquement la nouvelle entrée du journal)',
    '=== BIBLIOTHEQUE ===',
    '(facultatif : le fichier bibliotheque.json complet, seulement si tu le modifies)',
    '=== FIN ===',
    '',
    'Tu peux écrire librement avant le premier repère. Je copierai ta réponse en entier avec le bouton « Copier ».',
    '',
    '## Format de la séance (JSON)',
    '- Racine : "format": 1, "id" (court et nouveau : R1, R2…), "titre", et en option "sous_titre", "instrument", "note", "questions" ([{ "question", "reponse" }]).',
    '- "exercices" : liste ; chaque exercice a OBLIGATOIREMENT "num", "titre", "cordes", "frettes", "doigts", "duree_min" (nombre), "objectif".',
    '- Recommandé, pour un écran de téléphone : "action" (UNE phrase courte : ce que l\'élève fait), "doute" (le détail, caché derrière « Un doute ? »), "manche" : { "etapes": [ { "nom" (ex. "Lam", "2"), "doigts": { "index"|"majeur"|"annulaire"|"auriculaire": [corde 1 = Mi aigu à 6 = Mi grave, case] ou null = levé }, "muettes" (cordes à ne pas jouer) } ], en option "corde" (une seule corde jouée), "cases" ([première, dernière]), "pas_ms" (durée d\'une étape, 2000 par défaut) }. Le chrono compte au-delà de duree_min sans couper : une seule chose chronométrée par exercice.',
    '- En option : "tab" (lignes séparées par \\n), "consigne" (ancien champ, préférer "doute"), "mesure" (une valeur chiffrée que l\'élève relèvera), "metronome" : { "bpm", "mesure" ("2/4", "3/4", "4/4", "5/4", "6/8", "7/8", "12/8"), "subdivision" (1 à 4), "cible_bpm", "motif", "note" }.',
    '- Pour un instrument sans cordes, remplis "cordes", "frettes", "doigts" au mieux (piano : main, notes, doigtés).',
    '- Ne présente jamais comme exacte une tablature ou un tempo non vérifiés.',
  );
  if (c.etatMd.trim()) p.push('', '## État actuel du suivi (etat-actuel.md)', bloc('markdown', c.etatMd));
  if (c.journalMd.trim()) p.push('', '## Journal (dernières entrées)', bloc('markdown', finJournal(c.journalMd)));
  if (c.seance) p.push('', '## Séance actuellement prévue', bloc('json', JSON.stringify(c.seance, null, 2)));
  if (c.debriefs.length) {
    p.push('', `## Débrief${c.debriefs.length > 1 ? 's' : ''} à commenter`);
    for (const d of c.debriefs) p.push(bloc('json', JSON.stringify(d, null, 2)));
    p.push(
      "Ressenti de 1 (en forme, détendu) à 5 (épuisé, très tendu), 0 = non renseigné. duree_jouee_min ne compte que le temps où le minuteur tournait ; duree_reelle_min = durée de la séance depuis le premier exercice lancé (avant la version 2.3.1, elle pouvait être faussée : fie-toi alors à la somme des duree_jouee_min) ; passages = nombre de fois où l'exercice a été lancé depuis le début (0 = sauté, 2 = refait).",
    );
  }
  if (c.quiz?.trim()) {
    p.push(
      '',
      '## Quiz des notes sur le manche (depuis ton dernier bilan)',
      "Parties jouées dans l'appli, entre deux séances. Sers-t'en pour cibler les notes et les cordes qui résistent (questions de notes, exercices).",
      c.quiz.trim(),
    );
  }
  const props = c.propositions ?? [];
  if (c.bibliotheque?.morceaux.length || props.length) {
    p.push('', '## Bibliothèque de morceaux');
    if (c.bibliotheque?.morceaux.length)
      p.push('Fichier actuel (bibliotheque.json) :', bloc('json', JSON.stringify(c.bibliotheque, null, 2)));
    if (props.length) {
      p.push("Morceaux proposés par l'élève, en attente de ta réponse :");
      for (const { nom, p: x } of props)
        p.push(
          `- ${x.titre} (${x.artiste})${x.souhait ? ` : ${x.souhait}` : ''} [proposition : ${nom}]`,
          ...(x.source ? [bloc('text', x.source)] : []),
        );
      p.push(
        'Pour chaque proposition : vérifie la tablature et le tempo (cite ta source), choisis un petit passage à son niveau pour la fin de séance, puis ajoute le morceau à la bibliothèque avec "proposition" égal au nom indiqué entre crochets. Si tu ne peux pas vérifier, dis-le et pose tes questions.',
      );
    }
    p.push(
      'Format de bibliotheque.json : { "format": 1, "morceaux": [ { "id" (minuscules et tirets), "titre", "artiste", "statut" ("a-apprendre", "en-cours" ou "acquis"), en option "interprete", "instrument" (id), "tonalite", "accordage", "tempo_bpm", "mesure", "source", "note", "proposition", "passages": [ { "titre", "tab", "consigne", "tempo_bpm" } ], "son": { "appareil", "memoire", "type_ampli", "reglages": { "Gain": "…" }, "effets": [ { "nom", "reglages" } ], "guitare", "note" } } ] }. Les réglages de son sont des valeurs exactes. Renvoie toujours le fichier complet dans le bloc BIBLIOTHEQUE.',
    );
  }
  if (c.dernierBilan.trim()) p.push('', '## Ton dernier bilan', bloc('markdown', c.dernierBilan));
  return p.join('\n').trimEnd() + '\n';
}

const sans = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();
const REPERE = /^\s*\**\s*={2,}\s*([A-Za-zÀ-ÿ]+)\s*={2,}\s*\**\s*$/;

export interface Reponse {
  bilan?: string;
  seance?: Seance;
  etat?: string;
  journal?: string;
  bibliotheque?: Bibliotheque;
  erreurs: string[];
}

/** Retire un éventuel bloc de code autour d'une section. */
function deballer(texte: string): string {
  const t = texte.trim();
  const m = t.match(/^(`{3,}|~{3,})[^\n]*\n([\s\S]*?)\n\1\s*$/);
  return (m ? m[2] : t).trim();
}

/** Lit la réponse collée depuis l'IA. */
export function parseReply(texte: string): Reponse {
  const parts: Partial<Record<Section, string[]>> = {};
  let cur: Section | null = null;
  for (const ligne of texte.replace(/\r/g, '').split('\n')) {
    const m = ligne.match(REPERE);
    if (m) {
      const nom = sans(m[1]);
      cur = (SECTIONS as readonly string[]).includes(nom) ? (nom as Section) : null;
      if (cur) parts[cur] = [];
      continue;
    }
    if (cur) parts[cur]!.push(ligne);
  }
  const get = (s: Section) => (parts[s] ? deballer(parts[s]!.join('\n')) : undefined);
  const r: Reponse = { erreurs: [] };
  if (!Object.keys(parts).length) {
    r.erreurs.push(
      "Aucun repère « === SEANCE === », « === BILAN === »… trouvé. Copie la réponse de l'IA avec son bouton « Copier », ou demande-lui de reprendre le format.",
    );
    return r;
  }
  const bilan = get('BILAN');
  const etat = get('ETAT');
  const journal = get('JOURNAL');
  if (bilan) r.bilan = bilan + '\n';
  if (etat) r.etat = etat + '\n';
  if (journal) r.journal = journal;
  const seance = get('SEANCE');
  if (seance) {
    let v: unknown;
    try {
      v = JSON.parse(seance);
    } catch (e) {
      r.erreurs.push(`La séance n'est pas du JSON valide (${(e as Error).message}). Demande à l'IA de la corriger.`);
    }
    if (v !== undefined) {
      const pb = checkSeance(v);
      if (pb.length) r.erreurs.push(...pb.map((x) => `Séance : ${x}`));
      else r.seance = v as Seance;
    }
  }
  const biblio = get('BIBLIOTHEQUE');
  if (biblio) {
    let v: unknown;
    try {
      v = JSON.parse(biblio);
    } catch (e) {
      r.erreurs.push(
        `La bibliothèque n'est pas du JSON valide (${(e as Error).message}). Demande à l'IA de la corriger.`,
      );
    }
    if (v !== undefined) {
      const pb = checkBibliotheque(v);
      if (pb.length) r.erreurs.push(...pb.map((x) => `Bibliothèque : ${x}`));
      else r.bibliotheque = v as Bibliotheque;
    }
  }
  return r;
}

/** Ajoute une entrée à la fin du journal. */
export function appendJournal(md: string, entree: string): string {
  const base = md.trimEnd();
  return (base ? `${base}\n` : '') + entree.trim() + '\n';
}
