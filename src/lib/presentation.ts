// Présentation d'un exercice sur un écran : une action courte, le manche avec les doigts, le détail sur demande.
import type { ExerciceSeance, MancheExercice } from './types.ts';

export const DOIGTS = ['index', 'majeur', 'annulaire', 'auriculaire'] as const;
export type NomDoigt = (typeof DOIGTS)[number];

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const entier = (v: unknown, min: number, max: number) =>
  Number.isInteger(v) && (v as number) >= min && (v as number) <= max;

/** Cases à dessiner [première, dernière] : celles données par le prof, sinon celles où vont les doigts (au moins 3). */
export function plage(m: Pick<MancheExercice, 'cases' | 'etapes'>): [number, number] {
  if (Array.isArray(m.cases) && m.cases.length === 2) return [m.cases[0], m.cases[1]];
  const cs = m.etapes.flatMap((e) =>
    Object.values(e.doigts || {})
      .filter((p): p is [number, number] => Array.isArray(p) && p[1] > 0)
      .map((p) => p[1]),
  );
  if (!cs.length) return [1, 3];
  let a = Math.min(...cs);
  const b = Math.max(...cs, a + 2);
  if (b <= 4) a = 1;
  return [a, Math.max(b, a + 2)];
}

/** Phrase d'action affichée en grand (repli sur l'ancienne consigne pour les séances écrites avant). */
export const action = (e: ExerciceSeance) => String(e.action || e.consigne || e.objectif || '');

/** Texte de « Un doute ? » : le détail ; à défaut, l'ancienne consigne quand l'action la remplace. */
export function doute(e: ExerciceSeance): string[] {
  if (e.doute) return [String(e.doute)];
  return e.action && e.consigne ? [String(e.consigne)] : [];
}

/** Problèmes du bloc « manche » d'un exercice (liste vide si tout va bien). */
export function checkManche(v: unknown, nom: string): string[] {
  const err: string[] = [];
  if (!isObj(v)) return [`${nom} : « manche » doit être un objet.`];
  if (v.corde !== undefined && !entier(v.corde, 1, 6)) err.push(`${nom} : « manche.corde » va de 1 (Mi aigu) à 6.`);
  if (v.pas_ms !== undefined && !entier(v.pas_ms, 300, 10000))
    err.push(`${nom} : « manche.pas_ms » entre 300 et 10000 (millisecondes par étape).`);
  if (v.cases !== undefined) {
    const c = v.cases;
    if (
      !Array.isArray(c) ||
      c.length !== 2 ||
      !entier(c[0], 1, 22) ||
      !entier(c[1], 1, 24) ||
      c[1] - c[0] < 0 ||
      c[1] - c[0] > 5
    )
      err.push(`${nom} : « manche.cases » = [première, dernière], 6 cases au plus (ex. [1, 3]).`);
  }
  if (!Array.isArray(v.etapes) || v.etapes.length === 0) {
    err.push(`${nom} : « manche.etapes » doit contenir au moins une étape.`);
    return err;
  }
  v.etapes.forEach((e: unknown, k: number) => {
    const n = `${nom}, étape ${k + 1}`;
    if (!isObj(e)) return err.push(`${n} : ce n'est pas un objet.`);
    if (typeof e.nom !== 'string' || !e.nom.trim()) err.push(`${n} : il manque « nom » (ex. « Lam » ou « 2 »).`);
    if (!isObj(e.doigts)) err.push(`${n} : « doigts » doit être un objet (ex. { "index": [2, 1] }).`);
    else
      for (const [d, p] of Object.entries(e.doigts)) {
        if (!(DOIGTS as readonly string[]).includes(d))
          err.push(`${n} : doigt inconnu « ${d} » (possibles : ${DOIGTS.join(', ')}).`);
        else if (p !== null && !(Array.isArray(p) && p.length === 2 && entier(p[0], 1, 6) && entier(p[1], 0, 24)))
          err.push(`${n} : « ${d} » = [corde 1 à 6, case] ou null (doigt levé).`);
      }
    if (e.muettes !== undefined && !(Array.isArray(e.muettes) && e.muettes.every((s) => entier(s, 1, 6))))
      err.push(`${n} : « muettes » = liste de cordes de 1 à 6.`);
  });
  if (!err.length && Array.isArray(v.cases)) {
    const [a, b] = v.cases as number[];
    for (const e of v.etapes as { doigts: Record<string, [number, number] | null> }[])
      for (const [d, p] of Object.entries(e.doigts))
        if (p && p[1] > 0 && (p[1] < a || p[1] > b))
          err.push(`${nom} : « ${d} » case ${p[1]} hors de « manche.cases ».`);
  }
  return err;
}
