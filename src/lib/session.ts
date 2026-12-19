// Déroulé d'une séance et fabrication du débrief.
import { app, save, go, today, profil, inst } from './store.svelte.ts';
import { sync, closeRemoteCurrent } from './sync.svelte.ts';
import { buildDebrief, debriefName, findRetour } from './debrief.ts';
import { instrumentPaths } from './paths.ts';
import type { ExerciceSeance, SeanceEnCours } from './types.ts';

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

export function startSession(fromRemote?: SeanceEnCours) {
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
  } else return;
  touch();
  go(d.current.screen || 'ressenti');
}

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
