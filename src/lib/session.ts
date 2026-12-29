// Déroulé d'une séance et fabrication du débrief.
import { app, save, go, today, profil, inst } from './store.svelte.ts';
import { sync, closeRemoteCurrent } from './sync.svelte.ts';
import { buildDebrief, debriefName, findRetour } from './debrief.ts';
import { instrumentPaths } from './paths.ts';
import type { ExerciceSeance, Seance, SeanceEnCours } from './types.ts';

export { REQUIRED_FIELDS as REQUIRED } from './debrief.ts';

export function metroInit(e: ExerciceSeance) {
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
  const c = inst()?.current;
  if (c) c.majLe = new Date().toISOString();
  save();
}

/** Minuteur neuf pour l'exercice k. */
const timerFor = (s: Seance, k: number) => ({
  left: (Number(s.exercices[k]?.duree_min) || 0) * 60,
  endAt: null,
  startedAt: null,
  compte: false,
  ecoule: 0,
});

export function startSession(fromRemote?: SeanceEnCours, startAt = 0) {
  const d = inst();
  if (!d) return;
  const s = d.seance;
  if (fromRemote) {
    d.current = { ...fromRemote, device: undefined } as SeanceEnCours;
  } else if (s) {
    d.current = {
      seanceId: s.id,
      debut: new Date().toISOString(),
      screen: 'ressenti',
      ressenti: { fatigue: 0, tension: 0, note: '' },
      exIndex: startAt,
      timer: timerFor(s, startAt),
      exercices: s.exercices.map((e) => ({
        num: e.num,
        joueS: 0,
        texte: '',
        mesure: '',
        difficulte: false,
        metro: metroInit(e),
        passages: 0,
      })),
      douleur: false,
      questions: (s.questions || []).map(() => ({ reponse: '', vue: false })),
    };
  } else return;
  touch();
  go(d.current.screen || 'ressenti');
}

/** Va directement à l'exercice k (pour en choisir un, ou en refaire un). Le temps en cours est compté. */
export function goToExercise(k: number) {
  const d = inst();
  const c = d?.current;
  const s = d?.seance;
  if (!c || !s || k < 0 || k >= s.exercices.length) return;
  arreterChrono();
  c.exIndex = k;
  c.timer = timerFor(s, k);
  touch();
  go('ex');
}

/** Démarre (ou relance) le minuteur ; compte un passage chaque fois que l'exercice est repris depuis le début. */
export function countPassage() {
  const c = inst()?.current;
  if (!c || c.timer.compte) return;
  if (!c.premierDemarrage) c.premierDemarrage = new Date().toISOString();
  const x = c.exercices[c.exIndex];
  x.passages = (x.passages || 0) + 1;
  c.timer.compte = true;
}

/** Lance le chrono de l'exercice affiché (à l'ouverture de l'écran) ; il compte sans jamais s'arrêter tout seul. */
export function demarrerChrono() {
  const c = inst()?.current;
  if (!c || c.timer.startedAt) return;
  countPassage();
  c.timer.startedAt = Date.now();
  c.timer.endAt = null;
  touch();
}

/** Arrête le chrono et ajoute le temps au temps joué de l'exercice (pause, changement d'exercice, sortie de l'écran). */
export function arreterChrono() {
  const c = inst()?.current;
  const t = c?.timer;
  if (!c || !t?.startedAt) return;
  const s = Math.max(0, Math.round((Date.now() - t.startedAt) / 1000));
  c.exercices[c.exIndex].joueS += s;
  t.ecoule = (t.ecoule || 0) + s;
  t.startedAt = null;
  t.endAt = null;
  touch();
}

/** Secondes affichées par le chrono pour ce passage. */
export const secondesChrono = (t: SeanceEnCours['timer'], now = Date.now()) =>
  (t.ecoule || 0) + (t.startedAt ? Math.max(0, Math.floor((now - t.startedAt) / 1000)) : 0);

export function abandonSession() {
  const d = inst();
  if (d) d.current = null;
  save();
  go('home');
}

/** Construit le débrief, le met en file d'envoi et lance la synchro. */
export async function finishSession() {
  const p = profil();
  const d = inst();
  if (!p || !p.instrument || !d?.current || !d.seance) return;
  const c = d.current;
  const date = today();
  const debrief = buildDebrief({ seance: d.seance, current: c, device: app.root.device, date, fin: new Date() });
  const name = debriefName(date, c.seanceId, app.root.device);
  const path = `${instrumentPaths(p.config.dossier, p.instrument).debriefs}/${name}`;
  p.outbox.push({
    path,
    text: JSON.stringify(debrief, null, 2) + '\n',
    message: `Débrief ${c.seanceId} (VIAS Music Learn)`,
    mode: 'creer',
  });
  d.sent.push({ id: c.seanceId, date, path });
  // Visible tout de suite dans la progression, même hors ligne.
  d.debriefs[name] = { sha: '', d: debrief };
  d.current = null;
  save();
  go('fin');
  await sync();
  closeRemoteCurrent(c.seanceId);
}

/** Retour du prof pour une séance donnée (fichier dont le nom contient l'identifiant). */
export function retourFor(seanceId: string) {
  const d = inst();
  if (!d) return null;
  const n = findRetour(Object.keys(d.retours), seanceId);
  return n ? { name: n, ...d.retours[n] } : null;
}
