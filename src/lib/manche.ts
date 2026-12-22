// Quiz des notes sur le manche : fonctions pures, testées. Guitare en accordage standard.
import { NOTES, GUITARE_STANDARD, type Corde } from './pitch.ts';
import type { ResultatQuiz } from './types.ts';

export type Mode = 'note' | 'case';

export interface OptionsQuiz {
  mode: Mode;
  /** Dernière case proposée (0 = cordes à vide seulement). */
  caseMax: number;
  /** Seulement Do Ré Mi Fa Sol La Si, ou aussi les dièses. */
  dieses: boolean;
  /** Numéros des cordes à travailler (1 = Mi aigu … 6 = Mi grave). */
  cordes: number[];
}

export interface Question {
  corde: number;
  case: number;
  /** Indice de la note dans NOTES (0 = Do … 11 = Si). */
  note: number;
}

export const corde = (num: number): Corde => GUITARE_STANDARD.find((c) => c.num === num)!;

/** Indice (0-11) de la note jouée sur une corde à une case. */
export const noteA = (numCorde: number, c: number) => (corde(numCorde).midi + c) % 12;

export const estNaturelle = (note: number) => !NOTES[note].includes('♯');

/** Nom affiché : « Do♯ / Ré♭ » pour une note altérée, sinon « Do ». */
export function nomComplet(note: number): string {
  if (estNaturelle(note)) return NOTES[note];
  const bemol = NOTES[(note + 1) % 12];
  return `${NOTES[note]} / ${bemol}♭`;
}

/** Nom de la corde pour une consigne : « corde de La (5e) », « corde de Mi aigu (1re) ». */
export function nomCorde(num: number): string {
  return `corde de ${corde(num).nom} (${num === 1 ? '1re' : `${num}e`})`;
}

/** Toutes les positions possibles avec ces options. */
export function positions(o: OptionsQuiz): Question[] {
  const out: Question[] = [];
  for (const n of o.cordes) {
    for (let c = 0; c <= o.caseMax; c++) {
      const note = noteA(n, c);
      if (o.dieses || estNaturelle(note)) out.push({ corde: n, case: c, note });
    }
  }
  return out;
}

/** Cases d'une corde (dans la plage) où se trouve une note : la réponse peut être 0 et 12. */
export function casesDeLaNote(numCorde: number, note: number, caseMax: number): number[] {
  const out: number[] = [];
  for (let c = 0; c <= caseMax; c++) if (noteA(numCorde, c) === note) out.push(c);
  return out;
}

/**
 * Tire n questions au hasard, sans répéter deux fois de suite la même position
 * et en variant les cordes. En mode « case », une même note sur une même corde n'est posée qu'une fois
 * par tirage quand c'est possible (sinon la réponse 0 / 12 serait ambiguë à répétition).
 */
export function tirer(o: OptionsQuiz, n: number, rand: () => number = Math.random): Question[] {
  const tout = positions(o);
  if (!tout.length) return [];
  const cle = (q: Question) => (o.mode === 'case' ? `${q.corde}-${q.note}` : `${q.corde}-${q.case}`);
  const out: Question[] = [];
  let sac: Question[] = [];
  while (out.length < n) {
    if (!sac.length) {
      // Un « sac » contient chaque position une fois (une par clé), mélangée.
      const vus = new Set<string>();
      sac = tout
        .map((q) => ({ q, r: rand() }))
        .sort((a, b) => a.r - b.r)
        .map((x) => x.q)
        .filter((q) => (vus.has(cle(q)) ? false : (vus.add(cle(q)), true)));
    }
    const prec = out.at(-1);
    let i = sac.findIndex((q) => !prec || (q.corde !== prec.corde && cle(q) !== cle(prec)));
    if (i < 0) i = sac.findIndex((q) => !prec || cle(q) !== cle(prec));
    if (i < 0) i = 0;
    const q = sac.splice(i, 1)[0];
    // En mode « case », la position de référence est la plus proche du sillet.
    out.push(o.mode === 'case' ? { ...q, case: casesDeLaNote(q.corde, q.note, o.caseMax)[0] } : q);
  }
  return out;
}

/** Le chemin pour compter depuis la corde à vide : [{case: 0, note}, {case: 1, note}, …]. */
export function chemin(numCorde: number, c: number): { case: number; note: number }[] {
  return Array.from({ length: c + 1 }, (_, k) => ({ case: k, note: noteA(numCorde, k) }));
}

/** Les passages sans dièse rencontrés en comptant (Mi → Fa, Si → Do), là où l'on saute souvent une case de trop. */
export function demiTonsNaturels(numCorde: number, c: number): string[] {
  const out: string[] = [];
  const ch = chemin(numCorde, c);
  for (let k = 1; k < ch.length; k++) {
    const a = NOTES[ch[k - 1].note];
    const b = NOTES[ch[k].note];
    if ((a === 'Mi' && b === 'Fa') || (a === 'Si' && b === 'Do')) out.push(`${a} → ${b}`);
  }
  return out;
}

/** Explication d'une réponse : le comptage depuis la corde à vide. */
export function explication(q: Question): string {
  const ch = chemin(q.corde, q.case)
    .map((x) => (x.case === 0 ? `${NOTES[x.note]} (à vide)` : `${NOTES[x.note]} (${x.case})`))
    .join(' → ');
  const pieges = demiTonsNaturels(q.corde, q.case);
  const rappel = pieges.length
    ? ` Attention : ${pieges.join(' et ')} ne sont séparés que d'une case, il n'y a pas de dièse entre les deux.`
    : '';
  return `${ch}.${rappel}`;
}

/** Vérifie une réponse. Mode « note » : l'indice choisi. Mode « case » : la case touchée sur la bonne corde. */
export function juste(q: Question, mode: Mode, reponse: number, caseMax: number): boolean {
  return mode === 'note' ? reponse === q.note : casesDeLaNote(q.corde, q.note, caseMax).includes(reponse);
}

export interface Partie {
  options: OptionsQuiz;
  questions: Question[];
  /** Réponse donnée à chaque question posée (indice de note, ou case touchée). */
  reponses: number[];
  debut: Date;
  fin: Date;
  reprise: boolean;
}

const hhmmss = (d: Date) =>
  [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, '0')).join('');

/** Nom du fichier : <date>-<heure>-<appareil>.json (deux parties ne peuvent pas avoir le même). */
export const nomQuiz = (date: string, fin: Date, appareil: string) => `${date}-${hhmmss(fin)}-${appareil}.json`;

/** Fichier de résultat d'une partie, pour le suivi. Seules les questions répondues comptent. */
export function resultatQuiz(p: Partie, date: string, instrument: string | null, appareil: string): ResultatQuiz {
  const o = p.options;
  const reponses = p.reponses.map((r, k) => {
    const q = p.questions[k];
    return {
      corde: q.corde,
      case: q.case,
      note: NOTES[q.note],
      reponse: o.mode === 'note' ? NOTES[r] : `case ${r}`,
      juste: juste(q, o.mode, r, o.caseMax),
    };
  });
  return {
    format: 1,
    type: 'quiz-manche',
    instrument,
    date,
    debut: p.debut.toISOString(),
    fin: p.fin.toISOString(),
    appareil,
    exercice: o.mode === 'note' ? 'quelle-note' : 'ou-est-la-note',
    cases_max: o.caseMax,
    dieses: o.dieses,
    cordes: [...o.cordes].sort(),
    reprise: p.reprise,
    interrompue: reponses.length < p.questions.length,
    total: reponses.length,
    justes: reponses.filter((r) => r.juste).length,
    reponses,
  };
}

const jj = (date: string) => date.slice(8, 10) + '/' + date.slice(5, 7);
const libelle = (e: ResultatQuiz['exercice']) => (e === 'quelle-note' ? 'Quelle note ?' : 'Où est la note ?');

/** Résumé lisible des parties pour l'IA : une ligne par partie, puis les notes ratées le plus souvent. */
export function resumeQuiz(parties: ResultatQuiz[]): string {
  if (!parties.length) return '';
  const lignes = parties.map((r) => {
    const reglages = `cases 0 à ${r.cases_max}, ${r.dieses ? 'avec dièses' : 'naturelles'}, cordes ${r.cordes.join(' ')}`;
    const fautes = r.reponses
      .filter((x) => !x.juste)
      .map((x) => `${nomCorde(x.corde)} case ${x.case} = ${x.note}, répondu ${x.reponse}`);
    const etat = [r.reprise ? 'reprise des erreurs' : '', r.interrompue ? 'arrêtée avant la fin' : '']
      .filter(Boolean)
      .join(', ');
    return `- ${jj(r.date)} · ${libelle(r.exercice)} · ${reglages} · ${r.justes}/${r.total}${etat ? ` (${etat})` : ''}${
      fautes.length ? ` · erreurs : ${fautes.join(' ; ')}` : ''
    }`;
  });
  const compte = new Map<string, number>();
  for (const r of parties)
    for (const x of r.reponses.filter((y) => !y.juste)) compte.set(x.note, (compte.get(x.note) ?? 0) + 1);
  const pires = [...compte.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 5);
  if (pires.length) lignes.push(`- Notes ratées le plus souvent : ${pires.map(([n, k]) => `${n} (${k})`).join(', ')}`);
  return lignes.join('\n');
}
