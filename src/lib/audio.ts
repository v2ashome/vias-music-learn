// Enregistrements audio : gardés sur l'appareil uniquement (IndexedDB), jamais envoyés au dépôt.
import { createStore, del, get, set } from 'idb-keyval';

export interface Prise {
  id: string;
  /** Profil et instrument au moment de l'enregistrement. */
  profil: string;
  instrument: string | null;
  /** Séance et exercice, ou null pour un enregistrement libre. */
  seance: string | null;
  num: number | null;
  titre: string;
  /** ISO. */
  date: string;
  dureeS: number;
  taille: number;
  mime: string;
}

/** Durée maximale d'une prise : au-delà, l'enregistrement s'arrête seul. */
export const DUREE_MAX_S = 10 * 60;

// --- Fonctions pures (testées) ---

/** Premier format audio que le navigateur sait enregistrer (Opus d'abord : léger et de bonne qualité). */
export function choisirMime(supporte: (m: string) => boolean): string {
  const ordre = ['audio/webm;codecs=opus', 'audio/ogg;codecs=opus', 'audio/webm', 'audio/mp4'];
  return ordre.find((m) => supporte(m)) ?? '';
}

export const extension = (mime: string) =>
  mime.includes('ogg') ? 'ogg' : mime.includes('mp4') ? 'm4a' : mime.includes('webm') ? 'webm' : 'audio';

export function formatDuree(s: number): string {
  const t = Math.max(0, Math.round(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}

export function formatTaille(octets: number): string {
  if (octets < 1024 * 1024) return `${Math.max(1, Math.round(octets / 1024))} Ko`;
  if (octets < 1024 ** 3) return `${(octets / 1024 / 1024).toFixed(1).replace('.', ',')} Mo`;
  return `${(octets / 1024 ** 3).toFixed(1).replace('.', ',')} Go`;
}

/** Nom de fichier pour partager une prise : 2026-12-27-1905-R2-ex3.webm */
export function nomFichier(p: Prise): string {
  const d = new Date(p.date);
  const n2 = (x: number) => String(x).padStart(2, '0');
  const quand = `${d.getFullYear()}-${n2(d.getMonth() + 1)}-${n2(d.getDate())}-${n2(d.getHours())}${n2(d.getMinutes())}`;
  const quoi = p.seance ? `-${p.seance}${p.num != null ? `-ex${p.num}` : ''}` : '-libre';
  return `${quand}${quoi.replace(/[^A-Za-z0-9-]/g, '')}.${extension(p.mime)}`;
}

/** Prises d'un exercice, de la plus récente à la plus ancienne. */
export function prisesExercice(index: Prise[], profil: string, seance: string, num: number): Prise[] {
  return index.filter((p) => p.profil === profil && p.seance === seance && p.num === num).sort(plusRecente);
}

const plusRecente = (a: Prise, b: Prise) => b.date.localeCompare(a.date);

/** Regroupe les prises d'un profil par séance (les plus récentes d'abord), les libres à part. */
export function grouper(index: Prise[], profil: string): { titre: string; prises: Prise[] }[] {
  const miennes = index.filter((p) => p.profil === profil).sort(plusRecente);
  const groupes = new Map<string, Prise[]>();
  for (const p of miennes) {
    const cle = p.seance ? `Séance ${p.seance}` : 'Enregistrements libres';
    if (!groupes.has(cle)) groupes.set(cle, []);
    groupes.get(cle)!.push(p);
  }
  return [...groupes.entries()].map(([titre, prises]) => ({ titre, prises }));
}

// --- Stockage ---

const store = createStore('vml-audio', 'prises');
const INDEX = 'index';

export async function lireIndex(): Promise<Prise[]> {
  return ((await get(INDEX, store)) as Prise[] | undefined) ?? [];
}

export async function ajouterPrise(p: Prise, son: Blob): Promise<void> {
  await set(`son:${p.id}`, son, store);
  await set(INDEX, [...(await lireIndex()), p], store);
  // Demande au navigateur de ne pas effacer ces données quand l'espace manque (sans effet si refusé).
  navigator.storage?.persist?.().catch(() => {});
}

export async function lireSon(id: string): Promise<Blob | undefined> {
  return get(`son:${id}`, store);
}

export async function supprimerPrise(id: string): Promise<void> {
  await del(`son:${id}`, store);
  await set(
    INDEX,
    (await lireIndex()).filter((p) => p.id !== id),
    store,
  );
}

/** Place occupée par l'appli et place disponible, si le navigateur le dit. */
export async function placeUtilisee(): Promise<{ usage: number; quota: number } | null> {
  try {
    const e = await navigator.storage?.estimate?.();
    return e?.usage != null && e.quota != null ? { usage: e.usage, quota: e.quota } : null;
  } catch {
    return null;
  }
}
