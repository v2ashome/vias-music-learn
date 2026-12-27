// Synchronisation : envoie la file d'attente, puis récupère ce qui a changé en ligne.
import { app, save, profil, donnees, rattacherV1, type ProfilLocal, type Config, type Envoi } from './store.svelte.ts';
import { makeClient } from './github.js';
import { bibliothequePaths, instrumentPaths, profilPath } from './paths.ts';
import { lireBibliotheque } from './bibliotheque.ts';
import { parseProfil, checkSeance } from './validate.ts';
import { appendJournal } from './ia.ts';
import { messageErreur } from './onboarding.ts';
import type { Debrief, Instrument, Profil, PropositionMorceau, ResultatQuiz, SeanceEnCours } from './types.ts';

type Client = ReturnType<typeof makeClient>;

export const net = $state({
  online: navigator.onLine,
  syncing: false,
  error: '',
  remoteCurrent: null as (SeanceEnCours & { device?: string }) | null,
});

export function configured(p: ProfilLocal | null = profil()): boolean {
  const c = p?.config;
  return !!(c && c.token && c.owner && c.repo);
}

const client = (p: ProfilLocal) => makeClient(p.config);

let running: Promise<void> | null = null;
export function sync(): Promise<void> {
  if (running) return running;
  running = doSync().finally(() => (running = null));
  return running;
}

/** Envoie un fichier de la file d'attente. */
async function envoyer(gh: Client, e: Envoi) {
  const existing = await gh.readFile(e.path);
  if (e.mode === 'creer') {
    if (!existing) await gh.writeFile(e.path, e.text, e.message);
  } else if (e.mode === 'remplacer') {
    if (existing?.text !== e.text) await gh.writeFile(e.path, e.text, e.message, existing?.sha);
  } else {
    await gh.writeFile(e.path, appendJournal(existing?.text ?? '', e.text), e.message, existing?.sha);
  }
}

async function doSync() {
  const p = profil();
  if (!p || !configured(p) || !navigator.onLine) return;
  net.syncing = true;
  net.error = '';
  const gh = client(p);
  try {
    // 1. Envoi de la file d'attente (débriefs, fichiers venus de l'IA)
    for (const item of [...p.outbox]) {
      await envoyer(gh, item);
      p.outbox = p.outbox.filter((o) => !(o.path === item.path && o.text === item.text && o.mode === item.mode));
      save();
    }

    // 2. Profil et instruments
    const pf = await gh.readFile(profilPath(p.config.dossier));
    const lu = pf ? parseProfil(pf.text) : null;
    p.profilTrouve = !!pf;
    if (pf && !lu) net.error = 'profil.json est mal formé : préviens le prof.';
    if (lu) {
      p.nom = lu.nom;
      p.instruments = lu.instruments;
      if (!p.instrument || !lu.instruments.some((i) => i.id === p.instrument))
        p.instrument = lu.instruments[0]?.id ?? null;
    }
    await rattacherV1();
    await syncBibliotheque(gh, p);

    // 3. Instrument actif d'abord, puis les autres
    const ordre = [...p.instruments].sort((a, b) => Number(b.id === p.instrument) - Number(a.id === p.instrument));
    for (const i of ordre) await syncInstrument(gh, p, i);

    p.lastSync = new Date().toISOString();
    save();
  } catch (e) {
    net.error = `Synchro impossible. ${messageErreur(e, p.config, navigator.onLine)}`;
  } finally {
    net.syncing = false;
  }
}

async function syncBibliotheque(gh: Client, p: ProfilLocal) {
  const B = bibliothequePaths(p.config.dossier);
  const f = await gh.readFile(B.fichier);
  p.biblio = f ? lireBibliotheque(f.text) : { b: null, erreurs: [] };
  const liste = await gh.listDir(B.propositions);
  const next: NonNullable<ProfilLocal['propositions']> = {};
  for (const x of liste.filter((x) => x.type === 'file' && x.name.endsWith('.json'))) {
    const known = p.propositions?.[x.name];
    if (known && (known.sha === x.sha || known.sha === '')) next[x.name] = { ...known, sha: x.sha };
    else {
      const r = await gh.readFile(x.path);
      let prop: PropositionMorceau | null;
      try {
        prop = r ? JSON.parse(r.text) : null;
      } catch {
        prop = null;
      }
      next[x.name] = { sha: x.sha, p: prop };
    }
  }
  for (const [n, v] of Object.entries(p.propositions ?? {})) if (!next[n] && v.sha === '') next[n] = v;
  p.propositions = next;
  save();
}

async function syncInstrument(gh: Client, p: ProfilLocal, i: Instrument) {
  const P = instrumentPaths(p.config.dossier, i.id);
  const d = donnees(p, i.id);
  const actif = i.id === p.instrument;

  if (actif) await syncCurrent(gh, p, P.enCours, d.current);

  const seance = await gh.readFile(P.seance);
  if (seance) {
    try {
      const v = JSON.parse(seance.text);
      const pb = checkSeance(v);
      if (pb.length) {
        if (actif) net.error = `Séance de ${i.nom} incomplète : ${pb[0]}`;
      } else d.seance = v;
    } catch {
      if (actif) net.error = `La séance de ${i.nom} est mal formée (JSON) : préviens le prof.`;
    }
  } else d.seance = null;

  d.journalMd = (await gh.readFile(P.journal))?.text ?? '';
  d.etatMd = (await gh.readFile(P.etat))?.text ?? '';

  const retours = await gh.listDir(P.retours);
  const next: typeof d.retours = {};
  for (const f of retours.filter((f) => f.type === 'file' && f.name.endsWith('.md'))) {
    const known = d.retours[f.name];
    next[f.name] = known && known.sha === f.sha ? known : { text: (await gh.readFile(f.path))?.text ?? '', sha: f.sha };
  }
  d.retours = next;

  const debriefs = await gh.listDir(P.debriefs);
  const nextD: typeof d.debriefs = {};
  for (const f of debriefs.filter((f) => f.type === 'file' && f.name.endsWith('.json'))) {
    const known = d.debriefs[f.name];
    if (known && known.sha === f.sha) nextD[f.name] = known;
    else {
      const r = await gh.readFile(f.path);
      let dd: Debrief | null;
      try {
        dd = r ? JSON.parse(r.text) : null;
      } catch {
        dd = null;
      }
      nextD[f.name] = { sha: f.sha, d: dd };
    }
  }
  d.debriefs = nextD;

  const quiz = await gh.listDir(P.quiz);
  const nextQ: NonNullable<typeof d.quiz> = {};
  for (const f of quiz.filter((f) => f.type === 'file' && f.name.endsWith('.json'))) {
    const known = d.quiz?.[f.name];
    if (known && (known.sha === f.sha || known.sha === '')) nextQ[f.name] = { ...known, sha: f.sha };
    else {
      const r = await gh.readFile(f.path);
      let q: ResultatQuiz | null;
      try {
        q = r ? JSON.parse(r.text) : null;
      } catch {
        q = null;
      }
      nextQ[f.name] = { sha: f.sha, q };
    }
  }
  // Une partie encore dans la file d'envoi reste visible.
  for (const [n, v] of Object.entries(d.quiz ?? {})) if (!nextQ[n] && v.sha === '') nextQ[n] = v;
  d.quiz = nextQ;
  save();
}

async function syncCurrent(gh: Client, p: ProfilLocal, path: string, mine: SeanceEnCours | null) {
  const remote = await gh.readFile(path);
  let remoteData: (SeanceEnCours & { device?: string; termine?: boolean }) | null;
  try {
    remoteData = remote ? JSON.parse(remote.text) : null;
  } catch {
    remoteData = null;
  }
  if (mine) {
    const payload = JSON.stringify({ ...$state.snapshot(mine), device: app.root.device }, null, 2);
    if (!remoteData || remoteData.majLe !== mine.majLe) {
      await gh.writeFile(path, payload, `Séance ${mine.seanceId} en cours`, remote?.sha);
    }
    net.remoteCurrent = null;
  } else if (remoteData && !remoteData.termine && remoteData.device !== app.root.device) {
    net.remoteCurrent = remoteData;
  } else {
    net.remoteCurrent = null;
  }
}

/** Marque la séance partagée comme terminée (appelé à l'envoi du débrief). */
export async function closeRemoteCurrent(seanceId: string) {
  const p = profil();
  if (!p || !p.instrument || !configured(p) || !navigator.onLine) return;
  try {
    const gh = client(p);
    const path = instrumentPaths(p.config.dossier, p.instrument).enCours;
    const remote = await gh.readFile(path);
    await gh.writeFile(
      path,
      JSON.stringify({ seanceId, termine: true, majLe: new Date().toISOString() }, null, 2),
      `Séance ${seanceId} terminée`,
      remote?.sha,
    );
  } catch {
    /* sans gravité : retenté à la prochaine synchro */
  }
}

/** Écrit profil.json (création du profil ou ajout d'un instrument). Demande une connexion. */
export async function ecrireProfil(p: ProfilLocal, contenu: Profil) {
  const gh = client(p);
  const path = profilPath(p.config.dossier);
  const existing = await gh.readFile(path);
  await gh.writeFile(path, JSON.stringify(contenu, null, 2) + '\n', `Profil : ${contenu.nom}`, existing?.sha);
  p.nom = contenu.nom;
  p.instruments = contenu.instruments;
  p.profilTrouve = true;
  save();
}

export function startAutoSync() {
  window.addEventListener('online', () => {
    net.online = true;
    sync();
  });
  window.addEventListener('offline', () => {
    net.online = false;
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') sync();
  });
  setInterval(sync, 5 * 60 * 1000);
  sync();
}

export async function testConnection(config: Config) {
  const gh = makeClient(config);
  const repo = await gh.checkAccess();
  return repo.full_name as string;
}
