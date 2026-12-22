// Fabrication du débrief et recherche du retour du prof : fonctions pures, testées.
import type { Debrief, Seance, SeanceEnCours } from './types.ts';

/** Champs que le prof doit toujours donner pour chaque exercice. */
export const REQUIRED_FIELDS = ['cordes', 'frettes', 'doigts', 'duree_min', 'objectif'] as const;

/**
 * Écart au-delà duquel on considère que la séance a été interrompue (reprise un autre jour, appli
 * laissée ouverte) : la durée de la séance est alors le temps chronométré.
 */
export const INTERRUPTION_MIN = 180;

/** Temps chronométré (minuteurs) d'une séance, en minutes. */
export const tempsChronometre = (c: SeanceEnCours) => c.exercices.reduce((a, x) => a + (x.joueS || 0), 0) / 60;

/**
 * Durée de la séance : du premier exercice lancé jusqu'à l'envoi du débrief, pauses comprises.
 * Si la séance a visiblement été interrompue, on garde le temps chronométré.
 */
export function dureeSeance(c: SeanceEnCours, fin: Date): { debut: string; minutes: number } {
  const debut = c.premierDemarrage ?? c.debut;
  const mur = (fin.getTime() - new Date(debut).getTime()) / 60000;
  const joue = tempsChronometre(c);
  return { debut, minutes: Math.round(mur - joue > INTERRUPTION_MIN || mur < 0 ? joue : mur) };
}

/** Construit l'objet débrief envoyé au dépôt de suivi (format 1, voir MANUEL-IA.md). */
export function buildDebrief({
  seance: s,
  current: c,
  device,
  date,
  fin,
}: {
  seance: Seance;
  current: SeanceEnCours;
  device: string;
  date: string;
  fin: Date;
}): Debrief {
  const duree = dureeSeance(c, fin);
  return {
    format: 1,
    seance: c.seanceId,
    instrument: s.instrument || null,
    date,
    appareil: device,
    debut: duree.debut,
    fin: fin.toISOString(),
    duree_reelle_min: duree.minutes,
    ressenti: c.ressenti,
    douleur_poignet_main_avant_bras: c.douleur,
    exercices: s.exercices.map((e, i) => {
      const x = c.exercices[i];
      return {
        num: e.num,
        titre: e.titre,
        duree_prevue_min: e.duree_min,
        duree_jouee_min: Math.round((x.joueS / 60) * 10) / 10,
        passages: x.passages ?? (x.joueS > 0 ? 1 : 0),
        debrief: x.texte,
        ...(e.mesure ? { mesure: e.mesure, mesure_valeur: x.mesure === '' ? null : Number(x.mesure) } : {}),
        difficulte_ajoutee: x.difficulte,
        metronome: {
          utilise: !!x.metro?.used,
          tempo_bpm: x.metro?.used ? (x.metro.lastBpm ?? null) : null,
          mesure: x.metro?.mesure,
          preregle_bpm: e.metronome?.bpm ?? null,
        },
      };
    }),
    questions: (s.questions || []).map((q, i) => ({
      question: q.question,
      reponse_donnee: c.questions[i]?.reponse || '',
      reponse_attendue: q.reponse,
    })),
  };
}

/** Nom du fichier de débrief dans le dossier debriefs/ de l'instrument. */
export const debriefName = (date: string, seanceId: string, device: string) => `${date}-${seanceId}-${device}.json`;

/** Nom du fichier de retour le plus récent pour une séance, ou null. */
export function findRetour(names: string[], seanceId: string): string | null {
  const ok = names.filter(
    (n) => n.replace(/\.md$/, '').endsWith(`-${seanceId}`) || n.includes(`-${seanceId}-`) || n === `${seanceId}.md`,
  );
  ok.sort();
  return ok.at(-1) ?? null;
}
