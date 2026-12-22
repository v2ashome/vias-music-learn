// Formats des données échangées avec le dépôt de suivi (voir MANUEL-IA.md).

/** Instrument d'un profil : un dossier par instrument dans le dépôt. */
export interface Instrument {
  /** Nom du dossier : minuscules, chiffres et tirets (ex. « guitare-folk »). */
  id: string;
  nom: string;
  /** Précision libre (modèle, médiator ou doigts…). */
  detail?: string;
}

/** <dossier>/profil.json */
export interface Profil {
  format: 2;
  nom: string;
  instruments: Instrument[];
}

export interface MetronomePreset {
  bpm?: number;
  mesure?: string;
  subdivision?: number;
  accent?: boolean;
  cible_bpm?: number;
  motif?: string;
  note?: string;
}

export interface ExerciceSeance {
  num: number;
  titre: string;
  cordes: string;
  frettes: string;
  doigts: string;
  duree_min: number;
  objectif: string;
  tab?: string;
  mesure?: string;
  metronome?: MetronomePreset;
  [cle: string]: unknown;
}

/** <dossier>/<instrument>/seance-prochaine.json */
export interface Seance {
  format: number;
  id: string;
  titre?: string;
  sous_titre?: string;
  instrument?: string;
  note?: string;
  exercices: ExerciceSeance[];
  questions?: { question: string; reponse: string }[];
}

export interface DebriefExercice {
  num: number;
  titre: string;
  duree_prevue_min: number;
  duree_jouee_min: number;
  /** Nombre de fois où l'élève a lancé l'exercice depuis le début (2 = refait une fois). */
  passages?: number;
  debrief: string;
  mesure?: string;
  mesure_valeur?: number | null;
  difficulte_ajoutee: boolean;
  metronome: { utilise: boolean; tempo_bpm: number | null; mesure?: string; preregle_bpm: number | null };
}

/** <dossier>/<instrument>/debriefs/<date>-<séance>-<appareil>.json */
export interface Debrief {
  format: 1;
  seance: string;
  instrument: string | null;
  date: string;
  appareil: string;
  debut: string;
  fin: string;
  duree_reelle_min: number;
  ressenti: { fatigue: number; tension: number; note: string };
  douleur_poignet_main_avant_bras: boolean;
  exercices: DebriefExercice[];
  questions: { question: string; reponse_donnee: string; reponse_attendue: string }[];
}

/** État local d'une séance en cours (partagé via en-cours.json). */
export interface SeanceEnCours {
  seanceId: string;
  /** Ouverture de la séance (bouton Commencer). */
  debut: string;
  /** Premier lancement d'un minuteur : début réel du jeu. */
  premierDemarrage?: string;
  screen?: string;
  majLe?: string;
  ressenti: { fatigue: number; tension: number; note: string };
  exIndex: number;
  timer: { left: number; endAt: number | null; startedAt?: number | null; compte?: boolean };
  exercices: {
    num: number;
    joueS: number;
    texte: string;
    mesure: string;
    difficulte: boolean;
    /** Nombre de fois où l'exercice a été lancé depuis le début. */
    passages?: number;
    metro?: { used?: boolean; lastBpm?: number | null; mesure?: string; [k: string]: unknown };
  }[];
  douleur: boolean;
  questions: { reponse: string; vue?: boolean }[];
}
