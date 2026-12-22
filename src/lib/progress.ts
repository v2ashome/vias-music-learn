// Progression d'un instrument, calculée à partir des débriefs : fonctions pures, testées.
import { streak } from './dates.ts';
import type { Debrief } from './types.ts';

export interface Point {
  date: string;
  seance: string;
  valeur: number;
}

export interface SuiviExercice {
  titre: string;
  /** Nombre de fois où l'exercice a été joué (refaire compte deux fois, sauter ne compte pas). */
  fois: number;
  minutes: number;
  /** Intitulé de la mesure demandée par le prof (la plus récente). */
  mesure?: string;
  mesures: Point[];
  tempos: Point[];
  difficultesAjoutees: number;
  /** Rang de la dernière séance où l'exercice apparaît, et son numéro dans cette séance (pour le tri). */
  derniereSeance: number;
  num: number;
}

export interface Progression {
  seances: number;
  minutes: number;
  serie: number;
  derniere: string | null;
  ressenti: { date: string; fatigue: number; tension: number }[];
  douleurs: string[];
  notes: { justes: number; total: number };
  exercices: SuiviExercice[];
}

const norm = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
const same = (a: string, b: string) => norm(a) === norm(b);

export function progression(debriefs: Debrief[], now: Date = new Date()): Progression {
  const list = [...debriefs].sort((a, b) => (a.debut || a.date).localeCompare(b.debut || b.date));
  const ex = new Map<string, SuiviExercice>();
  let justes = 0;
  let total = 0;
  list.forEach((d, rang) => {
    for (const e of d.exercices || []) {
      const k = norm(e.titre || `#${e.num}`);
      const s = ex.get(k) ?? {
        titre: e.titre,
        fois: 0,
        minutes: 0,
        mesures: [],
        tempos: [],
        difficultesAjoutees: 0,
        derniereSeance: 0,
        num: 0,
      };
      s.titre = e.titre;
      s.derniereSeance = rang;
      s.num = Number(e.num) || 0;
      // Passages : absent dans les débriefs 2.0 ; 0 = exercice sauté.
      const passages = e.passages ?? ((Number(e.duree_jouee_min) || 0) > 0 ? 1 : 0);
      s.fois += passages;
      s.minutes += Number(e.duree_jouee_min) || 0;
      if (e.difficulte_ajoutee) s.difficultesAjoutees++;
      if (typeof e.mesure_valeur === 'number') {
        s.mesure = e.mesure;
        s.mesures.push({ date: d.date, seance: d.seance, valeur: e.mesure_valeur });
      }
      if (e.metronome?.utilise && typeof e.metronome.tempo_bpm === 'number')
        s.tempos.push({ date: d.date, seance: d.seance, valeur: e.metronome.tempo_bpm });
      ex.set(k, s);
    }
    for (const q of d.questions || []) {
      if (!q.reponse_donnee) continue;
      total++;
      if (same(q.reponse_donnee, q.reponse_attendue)) justes++;
    }
  });
  return {
    seances: list.length,
    // Temps chronométré des exercices : fiable même pour les débriefs dont duree_reelle_min est faussée
    // (séance ouverte un jour et jouée un autre, avant la 2.4).
    minutes: Math.round(
      list.reduce((a, d) => a + (d.exercices || []).reduce((b, e) => b + (Number(e.duree_jouee_min) || 0), 0), 0),
    ),
    serie: streak(
      list.map((d) => d.date),
      now,
    ),
    derniere: list.at(-1)?.date ?? null,
    ressenti: list
      .filter((d) => d.ressenti && (d.ressenti.fatigue || d.ressenti.tension))
      .map((d) => ({ date: d.date, fatigue: d.ressenti.fatigue, tension: d.ressenti.tension })),
    douleurs: list.filter((d) => d.douleur_poignet_main_avant_bras).map((d) => d.date),
    notes: { justes, total },
    // Exercices de la dernière séance d'abord, dans leur ordre, puis les plus anciens.
    exercices: [...ex.values()].sort((a, b) => b.derniereSeance - a.derniereSeance || a.num - b.num),
  };
}

/** Variation entre la première et la dernière valeur, ou null s'il n'y en a qu'une. */
export function evolution(points: Point[]): number | null {
  return points.length < 2 ? null : points.at(-1)!.valeur - points[0].valeur;
}
