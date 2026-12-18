// Synchronisation : envoie la file d'attente, puis récupère ce qui a changé en ligne.
import { app, save } from './store.svelte.js';
import { makeClient } from './github.js';

export const net = $state({ online: navigator.onLine, syncing: false, error: '', remoteCurrent: null });

const P = {
  seance: 'Suivi/seance-prochaine.json',
  journal: 'Suivi/journal.md',
  retours: 'Suivi/retours',
  debriefs: 'Suivi/debriefs',
  enCours: 'Suivi/en-cours.json',
};

export function configured() {
  const c = app.data.config;
  return !!(c.token && c.owner && c.repo);
}

function client() {
  return makeClient(app.data.config);
}

let running = null;
export function sync() {
  if (running) return running;
  running = doSync().finally(() => (running = null));
  return running;
}

async function doSync() {
  if (!configured() || !navigator.onLine) return;
  net.syncing = true;
  net.error = '';
  const gh = client();
  try {
    // 1. Envoi des débriefs en attente
    for (const item of [...app.data.outbox]) {
      const existing = await gh.readFile(item.path);
      if (!existing) await gh.writeFile(item.path, item.text, `Débrief ${item.id} (VIAS Music Learn)`);
      app.data.outbox = app.data.outbox.filter((o) => o.path !== item.path);
      save();
    }

    // 2. Séance en cours, partagée entre appareils
    await syncCurrent(gh);

    // 3. Récupération
    const seance = await gh.readFile(P.seance);
    if (seance) {
      try {
        app.data.seance = JSON.parse(seance.text);
      } catch {
        net.error = 'seance-prochaine.json est mal formé : préviens le prof.';
      }
    }
    const journal = await gh.readFile(P.journal);
    if (journal) app.data.journalMd = journal.text;

    const retours = await gh.listDir(P.retours);
    const next = {};
    for (const f of retours.filter((f) => f.type === 'file' && f.name.endsWith('.md'))) {
      const known = app.data.retours[f.name];
      next[f.name] = known && known.sha === f.sha ? known : { ...(await gh.readFile(f.path)), sha: f.sha };
    }
    app.data.retours = next;

    const debriefs = await gh.listDir(P.debriefs);
    app.data.debriefDates = [
      ...new Set(debriefs.map((f) => f.name.slice(0, 10)).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d))),
    ];

    app.data.lastSync = new Date().toISOString();
    save();
  } catch (e) {
    net.error =
      e.status === 401 ? "Clé d'accès refusée : vérifie-la dans les réglages." : `Synchro impossible : ${e.message}`;
  } finally {
    net.syncing = false;
  }
}

async function syncCurrent(gh) {
  const remote = await gh.readFile(P.enCours);
  const mine = app.data.current;
  let remoteData;
  try {
    remoteData = remote ? JSON.parse(remote.text) : null;
  } catch {
    remoteData = null;
  }

  if (mine) {
    const payload = JSON.stringify({ ...$state.snapshot(mine), device: app.data.device }, null, 2);
    if (!remoteData || remoteData.majLe !== mine.majLe) {
      await gh.writeFile(P.enCours, payload, `Séance ${mine.seanceId} en cours`, remote?.sha);
    }
    net.remoteCurrent = null;
  } else if (remoteData && !remoteData.termine && remoteData.device !== app.data.device) {
    net.remoteCurrent = remoteData;
  } else {
    net.remoteCurrent = null;
  }
}

/** Marque la séance partagée comme terminée (appelé à l'envoi du débrief). */
export async function closeRemoteCurrent(seanceId) {
  if (!configured() || !navigator.onLine) return;
  try {
    const gh = client();
    const remote = await gh.readFile(P.enCours);
    await gh.writeFile(
      P.enCours,
      JSON.stringify({ seanceId, termine: true, majLe: new Date().toISOString() }, null, 2),
      `Séance ${seanceId} terminée`,
      remote?.sha,
    );
  } catch {
    /* sans gravité : retenté à la prochaine synchro */
  }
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

export async function testConnection(config) {
  const gh = makeClient(config);
  const repo = await gh.checkAccess();
  return repo.full_name;
}
