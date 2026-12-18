// Fabrication du débrief et recherche du retour du prof : fonctions pures, testées.

/** Champs que le prof doit toujours donner pour chaque exercice. */
export const REQUIRED_FIELDS = ['cordes', 'frettes', 'doigts', 'duree_min', 'objectif'];

/** Construit l'objet débrief envoyé au dépôt de suivi (format 1, voir Suivi/APPLI.md). */
export function buildDebrief({ seance: s, current: c, device, date, fin }) {
  return {
    format: 1,
    seance: c.seanceId,
    instrument: s.instrument || null,
    date,
    appareil: device,
    debut: c.debut,
    fin: fin.toISOString(),
    duree_reelle_min: Math.round((fin - new Date(c.debut)) / 60000),
    ressenti: c.ressenti,
    douleur_poignet_main_avant_bras: c.douleur,
    exercices: s.exercices.map((e, i) => ({
      num: e.num,
      titre: e.titre,
      duree_prevue_min: e.duree_min,
      duree_jouee_min: Math.round((c.exercices[i].joueS / 60) * 10) / 10,
      debrief: c.exercices[i].texte,
      ...(e.mesure
        ? { mesure: e.mesure, mesure_valeur: c.exercices[i].mesure === '' ? null : Number(c.exercices[i].mesure) }
        : {}),
      difficulte_ajoutee: c.exercices[i].difficulte,
      metronome: {
        utilise: !!c.exercices[i].metro?.used,
        tempo_bpm: c.exercices[i].metro?.used ? c.exercices[i].metro.lastBpm : null,
        mesure: c.exercices[i].metro?.mesure,
        preregle_bpm: e.metronome?.bpm ?? null,
      },
    })),
    questions: (s.questions || []).map((q, i) => ({
      question: q.question,
      reponse_donnee: c.questions[i]?.reponse || '',
      reponse_attendue: q.reponse,
    })),
  };
}

/** Chemin du débrief dans le dépôt de suivi. */
export const debriefPath = (date, seanceId, device) => `Suivi/debriefs/${date}-${seanceId}-${device}.json`;

/** Nom du fichier de retour le plus récent pour une séance, ou null. */
export function findRetour(names, seanceId) {
  const ok = names.filter(
    (n) => n.replace(/\.md$/, '').endsWith(`-${seanceId}`) || n.includes(`-${seanceId}-`) || n === `${seanceId}.md`,
  );
  ok.sort();
  return ok.at(-1) ?? null;
}
