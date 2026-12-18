// Déroulé d'une séance et fabrication du débrief.
import { app, save, go, today } from './store.svelte.js';
import { sync, closeRemoteCurrent } from './sync.svelte.js';
import { buildDebrief, debriefPath, findRetour } from './debrief.js';

export { REQUIRED_FIELDS as REQUIRED } from './debrief.js';

export function metroInit(e) {
  const p = e.metronome || {};
  return {
    on: false,
    used: false,
    bpm: p.bpm || 80,
    mesure: p.mesure || '4/4',
    sub: p.subdivision || 1,
    accent: p.accent ?? true,
    lastBpm: null,
  };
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
      exercices: s.exercices.map((e) => ({
        num: e.num,
        joueS: 0,
        texte: '',
        mesure: '',
        difficulte: false,
        metro: metroInit(e),
      })),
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
  const debrief = buildDebrief({ seance: s, current: c, device: app.data.device, date, fin });
  const path = debriefPath(date, c.seanceId, app.data.device);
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
  const n = findRetour(Object.keys(app.data.retours), seanceId);
  return n ? { name: n, ...app.data.retours[n] } : null;
}
