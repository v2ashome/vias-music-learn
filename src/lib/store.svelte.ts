// État de l'appli, gardé sur l'appareil (IndexedDB) pour fonctionner hors ligne.
// V2 : plusieurs profils (un dépôt privé chacun), plusieurs instruments par profil.
import { del, get, set } from 'idb-keyval';
import type { OptionsQuiz } from './manche.ts';
import { DOSSIER_DEFAUT } from './paths.ts';
import type {
  Bibliotheque,
  Debrief,
  Instrument,
  PropositionMorceau,
  ResultatQuiz,
  Seance,
  SeanceEnCours,
} from './types.ts';

const KEY = 'vml-state-v2';
const KEY_V1 = 'vml-state-v1';

export interface Config {
  owner: string;
  repo: string;
  token: string;
  branch: string;
  dossier: string;
}

/** Fichier à envoyer : création (débrief), remplacement ou ajout en fin de fichier. */
export interface Envoi {
  path: string;
  text: string;
  message: string;
  mode: 'creer' | 'remplacer' | 'ajouter';
}

/** Copie locale d'un instrument. */
export interface DonneesInstrument {
  seance: Seance | null;
  journalMd: string;
  etatMd: string;
  retours: Record<string, { text: string; sha: string }>;
  debriefs: Record<string, { sha: string; d: Debrief | null }>;
  sent: { id: string; date: string; path: string }[];
  current: SeanceEnCours | null;
  /** Parties du quiz du manche (absent dans les états enregistrés avant 2.7). */
  quiz?: Record<string, { sha: string; q: ResultatQuiz | null }>;
}

export interface ProfilLocal {
  id: string;
  nom: string;
  config: Config;
  instruments: Instrument[];
  /** profil.json trouvé dans le dépôt ? (false = à créer) */
  profilTrouve: boolean;
  instrument: string | null;
  lastSync: string | null;
  outbox: Envoi[];
  par: Record<string, DonneesInstrument>;
  /** Bibliothèque de morceaux lue dans le dépôt (absent avant 2.9). */
  biblio?: { b: Bibliotheque | null; erreurs: string[] };
  /** Propositions de morceaux faites depuis l'appli (absent avant 2.9). */
  propositions?: Record<string, { sha: string; p: PropositionMorceau | null }>;
}

export interface Racine {
  version: 2;
  prefs: { theme: string; tabSize: string; quiz?: OptionsQuiz };
  device: string;
  profils: ProfilLocal[];
  profilActif: string | null;
}

const rid = () => Math.random().toString(36).slice(2, 6);

export const configDefaut = (): Config => ({
  owner: '',
  repo: 'vias-music-learn-suivi',
  token: '',
  branch: 'main',
  dossier: DOSSIER_DEFAUT,
});

export const donneesVides = (): DonneesInstrument => ({
  seance: null,
  journalMd: '',
  etatMd: '',
  retours: {},
  debriefs: {},
  sent: [],
  current: null,
});

export function nouveauProfil(config: Config): ProfilLocal {
  return {
    id: rid() + rid(),
    nom: '',
    config,
    instruments: [],
    profilTrouve: false,
    instrument: null,
    lastSync: null,
    outbox: [],
    par: {},
  };
}

const initial = (): Racine => ({
  version: 2,
  prefs: { theme: 'sombre', tabSize: 'normal' },
  device: rid(),
  profils: [],
  profilActif: null,
});

/** Données V1 (un seul dépôt, un seul instrument) gardées jusqu'à la première synchro V2. */
let v1: Record<string, unknown> | null = null;

export const app = $state({ ready: false, root: initial() as Racine, screen: 'home' });

/** Convertit l'état V1 : la configuration devient le premier profil. */
export function migrerV1(old: Record<string, any>): { root: Racine; reste: Record<string, unknown> | null } {
  const root = initial();
  if (old.device) root.device = old.device;
  if (old.prefs) root.prefs = { ...root.prefs, ...old.prefs };
  const c = old.config || {};
  if (c.token) {
    const p = nouveauProfil({ ...configDefaut(), ...c, dossier: DOSSIER_DEFAUT });
    root.profils.push(p);
    root.profilActif = p.id;
  }
  const reste = old.current || old.sent?.length ? { current: old.current ?? null, sent: old.sent ?? [] } : null;
  return { root, reste };
}

export async function loadState() {
  const saved = (await get(KEY)) as Racine | undefined;
  if (saved) {
    const base = initial();
    app.root = { ...base, ...saved, prefs: { ...base.prefs, ...saved.prefs } };
    v1 = ((await get(KEY_V1)) as { reste?: Record<string, unknown> })?.reste ?? null;
  } else {
    const old = (await get(KEY_V1)) as Record<string, any> | undefined;
    if (old && !old.migre) {
      const { root, reste } = migrerV1(old);
      app.root = root;
      v1 = reste;
      // On garde l'ancien état (marqué migré) tant que la séance V1 n'est pas rattachée.
      await set(KEY_V1, { migre: true, reste });
      await set(KEY, $state.snapshot(app.root));
    }
  }
  const d = inst();
  if (d?.current) app.screen = d.current.screen || 'home';
  app.ready = true;
}

/** Rattache une séance commencée en V1 au premier instrument connu (appelé après synchro). */
export async function rattacherV1() {
  const p = profil();
  if (!v1 || !p || !p.instrument) return;
  const d = donnees(p, p.instrument);
  if (!d.current && v1.current) d.current = v1.current as SeanceEnCours;
  if (Array.isArray(v1.sent)) d.sent = [...(v1.sent as DonneesInstrument['sent']), ...d.sent];
  v1 = null;
  await del(KEY_V1);
  save();
}

let pending: ReturnType<typeof setTimeout> | undefined;
export function save() {
  clearTimeout(pending);
  pending = setTimeout(() => set(KEY, $state.snapshot(app.root)), 150);
}

/** Profil actif, ou null. */
export function profil(): ProfilLocal | null {
  return app.root.profils.find((p) => p.id === app.root.profilActif) ?? null;
}

/** Instrument actif du profil actif, ou null. */
export function instrument(): Instrument | null {
  const p = profil();
  return p?.instruments.find((i) => i.id === p.instrument) ?? null;
}

export function donnees(p: ProfilLocal, instrumentId: string): DonneesInstrument {
  if (!p.par[instrumentId]) p.par[instrumentId] = donneesVides();
  return p.par[instrumentId];
}

/** Données de l'instrument actif (null sans profil ou sans instrument). */
export function inst(): DonneesInstrument | null {
  const p = profil();
  if (!p || !p.instrument) return null;
  return p.par[p.instrument] ?? null;
}

export function go(screen: string) {
  app.screen = screen;
  const d = inst();
  if (d?.current) {
    d.current.screen = screen;
    save();
  }
}

export function choisirProfil(id: string) {
  app.root.profilActif = id;
  save();
  go('home');
}

export function choisirInstrument(id: string) {
  const p = profil();
  if (!p) return;
  p.instrument = id;
  donnees(p, id);
  save();
  go('home');
}

export { today, streak } from './dates.ts';
