// Vérification des fichiers écrits par le prof (humain ou IA) avant de les utiliser.
import { REQUIRED_FIELDS } from './debrief.ts';
import { MESURES } from './metronome.js';
import { checkManche } from './presentation.ts';
import type { Profil, Seance } from './types.ts';

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const filled = (v: unknown) => (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'string' && v.trim() !== '');

/** Renvoie la liste des problèmes d'une séance (vide si elle est utilisable). */
export function checkSeance(v: unknown): string[] {
  const err: string[] = [];
  if (!isObj(v)) return ["La séance n'est pas un objet JSON."];
  if (!filled(v.id)) err.push('Il manque « id » (identifiant de la séance, ex. R2).');
  if (!Array.isArray(v.exercices) || v.exercices.length === 0) {
    err.push('Il faut au moins un exercice dans « exercices ».');
    return err;
  }
  v.exercices.forEach((e: unknown, i: number) => {
    const nom = `Exercice ${i + 1}`;
    if (!isObj(e)) return err.push(`${nom} : ce n'est pas un objet.`);
    for (const k of ['num', 'titre', ...REQUIRED_FIELDS]) if (!filled(e[k])) err.push(`${nom} : il manque « ${k} ».`);
    if (e.duree_min !== undefined && !(Number(e.duree_min) > 0))
      err.push(`${nom} : « duree_min » doit être un nombre.`);
    for (const k of ['action', 'doute'])
      if (e[k] !== undefined && typeof e[k] !== 'string') err.push(`${nom} : « ${k} » doit être un texte.`);
    if (e.manche !== undefined) err.push(...checkManche(e.manche, nom));
    if (e.metronome !== undefined) {
      if (!isObj(e.metronome)) err.push(`${nom} : « metronome » doit être un objet.`);
      else {
        const m = e.metronome;
        if (m.bpm !== undefined && !(Number(m.bpm) >= 20 && Number(m.bpm) <= 300))
          err.push(`${nom} : tempo entre 20 et 300 bpm.`);
        if (m.mesure !== undefined && !MESURES.includes(String(m.mesure)))
          err.push(`${nom} : mesure inconnue « ${m.mesure} » (possibles : ${MESURES.join(', ')}).`);
      }
    }
  });
  if (v.questions !== undefined) {
    if (!Array.isArray(v.questions)) err.push('« questions » doit être une liste.');
    else
      v.questions.forEach((q: unknown, i: number) => {
        if (!isObj(q) || !filled(q.question) || !filled(q.reponse))
          err.push(`Question ${i + 1} : il faut « question » et « reponse ».`);
      });
  }
  return err;
}

export function isSeance(v: unknown): v is Seance {
  return checkSeance(v).length === 0;
}

/** Lit profil.json ; renvoie null s'il est inutilisable. */
export function parseProfil(text: string): Profil | null {
  try {
    const v = JSON.parse(text);
    if (!isObj(v) || !Array.isArray(v.instruments)) return null;
    const instruments = v.instruments
      .filter((i: unknown) => isObj(i) && typeof i.id === 'string' && /^[a-z0-9-]+$/.test(i.id))
      .map((i: Record<string, unknown>) => ({
        id: String(i.id),
        nom: String(i.nom || i.id),
        ...(i.detail ? { detail: String(i.detail) } : {}),
      }));
    return { format: 2, nom: String(v.nom || ''), instruments };
  } catch {
    return null;
  }
}
