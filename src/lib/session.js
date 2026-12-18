// Déroulé d'une séance et fabrication du débrief.
import { app, save, go, today } from './store.svelte.js';
import { sync, closeRemoteCurrent } from './sync.svelte.js';

export const REQUIRED = ['cordes', 'frettes', 'doigts', 'duree_min', 'objectif'];

export function metroInit(e) {
  const p = e.metronome || {};
  return { on: false, used: false, bpm: p.bpm || 80, mesure: p.mesure || '4/4', sub: p.subdivision || 1, accent: p.accent ?? true, lastBpm: null };
}

export function touch() {
  if (app.data.current) app.data.current.majLe = new Date().toISOString();
  save();
}

export function startSession(fromRemote) {
  const s = app.data.seance;
  if (fromRemote) {
    app.data.current = { ...fromRemote, device: undefined };
  } else {
    app.data.current = {
      seanceId: s.id,
      debut: new Date().toISOString(),
      screen: 'ressenti',
      ressenti: { fatigue: 0, tension: 0, note: '' },
      exIndex: 0,
      timer: { left: (s.exercices[0]?.duree_min || 0) * 60, endAt: null },
      exercices: s.exercices.map((e) => ({ num: e.num, joueS: 0, texte: '', mesure: '', difficulte: false, metro: metroInit(e) })),
      douleur: false,
      questions: (s.questions || []).map(() => ({ reponse: '', vue: false })),
    };
  }
  touch();
  go(app.data.current.screen || 'ressenti');
}

export function abandonSession() {
  app.data.current = null;
  save();
  go('home');
}

/** Construit le débrief, le met en file d'envoi et lance la synchro. */
export async function finishSession() {
  const c = app.data.current;
  const s = app.data.seance;
  const fin = new Date();
  const date = today();
  const debrief = {
    format: 1,
    seance: c.seanceId,
    instrument: s.instrument || null,
    date,
    appareil: app.data.device,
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
      ...(e.mesure ? { mesure: e.mesure, mesure_valeur: c.exercices[i].mesure === '' ? null : Number(c.exercices[i].mesure) } : {}),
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
  const path = `Suivi/debriefs/${date}-${c.seanceId}-${app.data.device}.json`;
  app.data.outbox.push({ id: c.seanceId, path, text: JSON.stringify(debrief, null, 2) + '\n' });
  app.data.sent.push({ id: c.seanceId, date, path });
  if (!app.data.debriefDates.includes(date)) app.data.debriefDates.push(date);
  app.data.current = null;
  save();
  go('fin');
  await sync();
  closeRemoteCurrent(c.seanceId);
}

/** Retour du prof pour une séance donnée (fichier dont le nom contient l'identifiant). */
export function retourFor(seanceId) {
  const names = Object.keys(app.data.retours).filter((n) => n.replace(/\.md$/, '').endsWith(`-${seanceId}`) || n.includes(`-${seanceId}-`) || n === `${seanceId}.md`);
  names.sort();
  const n = names.at(-1);
  return n ? { name: n, ...app.data.retours[n] } : null;
}
