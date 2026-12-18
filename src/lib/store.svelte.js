// État de l'appli, gardé sur l'appareil (IndexedDB) pour fonctionner hors ligne.
import { get, set } from 'idb-keyval';

const KEY = 'vml-state-v1';

function deviceId() {
  return Math.random().toString(36).slice(2, 6);
}

const initial = () => ({
  config: { owner: 'v2ashome', repo: 'vias-music-learn-suivi', token: '', branch: 'main' },
  prefs: { theme: 'sombre', tabSize: 'normal' },
  device: deviceId(),
  // Copie locale du dépôt
  seance: null, // contenu de Suivi/seance-prochaine.json
  journalMd: '',
  retours: {}, // nom de fichier -> { text, sha }
  debriefDates: [], // dates (AAAA-MM-JJ) des débriefs présents en ligne
  lastSync: null,
  // Travail local
  current: null, // séance en cours
  outbox: [], // débriefs en attente d'envoi : { path, text, id }
  sent: [], // historique local : { id, seance, date, path }
});

export const app = $state({ ready: false, data: initial(), screen: 'home' });

export async function loadState() {
  const saved = await get(KEY);
  if (saved) {
    const base = initial();
    app.data = { ...base, ...saved, config: { ...base.config, ...saved.config }, prefs: { ...base.prefs, ...saved.prefs } };
  }
  if (app.data.current) app.screen = app.data.current.screen || 'home';
  app.ready = true;
}

let pending = null;
export function save() {
  clearTimeout(pending);
  pending = setTimeout(() => set(KEY, $state.snapshot(app.data)), 150);
}

export function go(screen) {
  app.screen = screen;
  if (app.data.current) {
    app.data.current.screen = screen;
    save();
  }
}

export function today() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Série de jours consécutifs joués, jusqu'à aujourd'hui ou hier. */
export function streak(dates) {
  const set = new Set(dates);
  const d = new Date();
  const key = (x) => x.toISOString().slice(0, 10);
  const local = (x) => new Date(x.getTime() - x.getTimezoneOffset() * 60000);
  let n = 0;
  if (!set.has(key(local(d)))) d.setDate(d.getDate() - 1);
  while (set.has(key(local(d)))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}
