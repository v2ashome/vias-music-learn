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
  /** Une phrase courte : ce que l'élève fait, affichée en grand. */
  action?: string;
  /** Le détail, caché derrière « Un doute ? ». */
  doute?: string;
  /** Manche dessiné où les doigts se déplacent d'étape en étape. */
  manche?: MancheExercice;
  [cle: string]: unknown;
}

/** Position d'un doigt : [corde 1 (Mi aigu) à 6, case] ; null = doigt levé. */
export type PositionDoigt = [number, number] | null;

export interface EtapeManche {
  nom: string;
  doigts: Partial<Record<'index' | 'majeur' | 'annulaire' | 'auriculaire', PositionDoigt>>;
  /** Cordes à ne pas jouer (grisées). */
  muettes?: number[];
}

export interface MancheExercice {
  /** [première, dernière] case dessinée ; par défaut celles où vont les doigts. */
  cases?: [number, number];
  /** Une seule corde jouée : les autres sont grisées. */
  corde?: number;
  /** Durée d'une étape en millisecondes (2000 par défaut). */
  pas_ms?: number;
  etapes: EtapeManche[];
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
  /** Chrono de l'exercice affiché : startedAt = en marche ; ecoule = secondes déjà comptées pour ce passage. */
  timer: {
    left: number;
    endAt: number | null;
    startedAt?: number | null;
    compte?: boolean;
    ecoule?: number;
    pause?: boolean;
  };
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

/** Une réponse du quiz du manche. */
export interface ReponseQuiz {
  /** 1 = Mi aigu … 6 = Mi grave. */
  corde: number;
  /** Case de la note demandée (la plus proche du sillet en mode « où est la note »). */
  case: number;
  /** Note attendue, en français (« Do♯ »). */
  note: string;
  /** Ce que l'élève a répondu : une note (« Ré ») ou une case (« case 4 »). */
  reponse: string;
  juste: boolean;
}

/** <dossier>/<instrument>/quiz/<date>-<heure>-<appareil>.json, écrit par l'appli à la fin d'une partie. */
export interface ResultatQuiz {
  format: 1;
  type: 'quiz-manche';
  instrument: string | null;
  date: string;
  debut: string;
  fin: string;
  appareil: string;
  /** « quelle-note » : nommer la note montrée ; « ou-est-la-note » : toucher la case. */
  exercice: 'quelle-note' | 'ou-est-la-note';
  cases_max: number;
  dieses: boolean;
  cordes: number[];
  /** Partie « Refaire mes erreurs ». */
  reprise: boolean;
  /** Partie arrêtée avant la fin. */
  interrompue: boolean;
  total: number;
  justes: number;
  reponses: ReponseQuiz[];
}

/** Un passage d'un morceau, travaillé à part (tablature vérifiée par le prof). */
export interface PassageMorceau {
  titre: string;
  tab?: string;
  consigne?: string;
  tempo_bpm?: number;
}

/** Réglages de son conseillés (ampli ou multi-effet), valeurs exactes. */
export interface SonMorceau {
  appareil: string;
  memoire?: string;
  type_ampli?: string;
  /** Réglages de l'ampli, dans l'ordre d'affichage : { "Gain": "4", "Volume": "5" }. */
  reglages?: Record<string, string | number>;
  effets?: { nom: string; reglages?: Record<string, string | number> }[];
  guitare?: string;
  note?: string;
}

export interface Morceau {
  id: string;
  titre: string;
  artiste: string;
  /** Musicien à imiter (« Mick Ronson »), si utile. */
  interprete?: string;
  /** Instrument du profil concerné (id), ou absent pour tous. */
  instrument?: string;
  statut: 'a-apprendre' | 'en-cours' | 'acquis';
  tonalite?: string;
  accordage?: string;
  tempo_bpm?: number;
  mesure?: string;
  /** D'où viennent la tablature et le tempo (vérifiés). */
  source?: string;
  note?: string;
  passages?: PassageMorceau[];
  son?: SonMorceau;
  /** Nom du fichier de proposition de l'élève auquel ce morceau répond. */
  proposition?: string;
}

/** <dossier>/bibliotheque.json, écrit par le prof. */
export interface Bibliotheque {
  format: 1;
  morceaux: Morceau[];
}

/** <dossier>/bibliotheque/propositions/<date>-<titre>-<appareil>.json, écrit par l'appli. */
export interface PropositionMorceau {
  format: 1;
  type: 'proposition-morceau';
  date: string;
  appareil: string;
  titre: string;
  artiste: string;
  instrument: string | null;
  /** Lien ou tablature collée. */
  source: string;
  /** Ce que l'élève veut travailler. */
  souhait: string;
}
