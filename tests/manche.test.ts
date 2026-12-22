import { describe, expect, it } from 'vitest';
import {
  casesDeLaNote,
  demiTonsNaturels,
  explication,
  juste,
  noteA,
  nomQuiz,
  resultatQuiz,
  resumeQuiz,
  nomComplet,
  nomCorde,
  positions,
  tirer,
  type OptionsQuiz,
} from '../src/lib/manche.ts';
import { NOTES } from '../src/lib/pitch.ts';

const nom = (n: number) => NOTES[n];
const base: OptionsQuiz = { mode: 'note', caseMax: 5, dieses: false, cordes: [1, 2, 3, 4, 5, 6] };

// Générateur pseudo-aléatoire reproductible.
function graine(s: number) {
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

describe('notes du manche', () => {
  it('cordes à vide en accordage standard', () => {
    expect([6, 5, 4, 3, 2, 1].map((c) => nom(noteA(c, 0)))).toEqual(['Mi', 'La', 'Ré', 'Sol', 'Si', 'Mi']);
  });
  it('les questions de R1', () => {
    expect(nom(noteA(5, 3))).toBe('Do');
    expect(nom(noteA(6, 5))).toBe('La');
    expect(nom(noteA(4, 2))).toBe('Mi');
    expect(nom(noteA(2, 1))).toBe('Do');
    expect(nom(noteA(3, 5))).toBe('Do');
  });
  it('case 12 = corde à vide une octave plus haut', () => {
    for (const c of [1, 2, 3, 4, 5, 6]) expect(noteA(c, 12)).toBe(noteA(c, 0));
  });
  it('noms : dièse et bémol pour les notes altérées', () => {
    expect(nomComplet(1)).toBe('Do♯ / Ré♭');
    expect(nomComplet(10)).toBe('La♯ / Si♭');
    expect(nomComplet(4)).toBe('Mi');
    expect(nomCorde(1)).toBe('corde de Mi aigu (1re)');
    expect(nomCorde(5)).toBe('corde de La (5e)');
  });
});

describe('positions et tirage', () => {
  it('sans dièses, seulement des notes naturelles', () => {
    const p = positions(base);
    expect(p.every((q) => !NOTES[q.note].includes('♯'))).toBe(true);
    // Corde de La, cases 0 à 5 : La, Si, Do, Ré → 4 positions.
    expect(p.filter((q) => q.corde === 5).map((q) => q.case)).toEqual([0, 2, 3, 5]);
  });
  it('avec dièses, toutes les cases', () => {
    expect(positions({ ...base, dieses: true, cordes: [5] })).toHaveLength(6);
  });
  it('tire le nombre demandé, sans répéter la même position deux fois de suite', () => {
    const qs = tirer(base, 30, graine(7));
    expect(qs).toHaveLength(30);
    for (let i = 1; i < qs.length; i++)
      expect(`${qs[i].corde}-${qs[i].case}`).not.toBe(`${qs[i - 1].corde}-${qs[i - 1].case}`);
  });
  it('varie les cordes', () => {
    const qs = tirer(base, 10, graine(3));
    expect(new Set(qs.map((q) => q.corde)).size).toBeGreaterThanOrEqual(4);
  });
  it('une seule corde : fonctionne quand même', () => {
    const qs = tirer({ ...base, cordes: [5] }, 10, graine(1));
    expect(qs).toHaveLength(10);
    expect(qs.every((q) => q.corde === 5)).toBe(true);
  });
  it('aucune corde : aucune question', () => expect(tirer({ ...base, cordes: [] }, 10)).toEqual([]));
  it('mode case : la position de référence est la plus proche du sillet', () => {
    const qs = tirer({ ...base, mode: 'case', caseMax: 12, cordes: [5] }, 20, graine(5));
    for (const q of qs) expect(q.case).toBe(casesDeLaNote(5, q.note, 12)[0]);
  });
});

describe('correction', () => {
  it('mode note : accepte la bonne note', () => {
    const q = { corde: 5, case: 3, note: 0 };
    expect(juste(q, 'note', 0, 5)).toBe(true);
    expect(juste(q, 'note', 2, 5)).toBe(false);
  });
  it('mode case : accepte la case 0 comme la case 12', () => {
    const q = { corde: 5, case: 0, note: 9 };
    expect(juste(q, 'case', 12, 12)).toBe(true);
    expect(juste(q, 'case', 0, 12)).toBe(true);
    expect(juste(q, 'case', 2, 12)).toBe(false);
  });
  it('explique le comptage et signale Si → Do', () => {
    const e = explication({ corde: 5, case: 3, note: 0 });
    expect(e).toBe(
      "La (à vide) → La♯ (1) → Si (2) → Do (3). Attention : Si → Do ne sont séparés que d'une case, il n'y a pas de dièse entre les deux.",
    );
  });
  it('signale Mi → Fa', () => expect(demiTonsNaturels(4, 3)).toEqual(['Mi → Fa']));
  it('pas de rappel quand on ne passe ni Mi → Fa ni Si → Do', () =>
    expect(explication({ corde: 4, case: 2, note: 4 })).not.toContain('Attention'));
});

describe('résultat pour le suivi', () => {
  const partie = (mode: 'note' | 'case', reponses: number[], nb = reponses.length) => ({
    options: { ...base, mode },
    questions: [
      { corde: 5, case: 3, note: 0 },
      { corde: 4, case: 2, note: 4 },
      { corde: 6, case: 5, note: 9 },
    ].slice(0, nb),
    reponses,
    debut: new Date('2026-12-22T19:20:00Z'),
    fin: new Date('2026-12-22T19:21:00Z'),
    reprise: false,
  });
  it('mode note : notes en toutes lettres, score', () => {
    const r = resultatQuiz(partie('note', [0, 5, 9]), '2026-12-22', 'Guitare folk', 'dv');
    expect(r.exercice).toBe('quelle-note');
    expect(r.reponses[1]).toEqual({ corde: 4, case: 2, note: 'Mi', reponse: 'Fa', juste: false });
    expect([r.total, r.justes, r.interrompue]).toEqual([3, 2, false]);
  });
  it('mode case : la case touchée', () => {
    const r = resultatQuiz(partie('case', [3, 1]), '2026-12-22', null, 'dv');
    expect(r.exercice).toBe('ou-est-la-note');
    expect(r.reponses.map((x) => x.reponse)).toEqual(['case 3', 'case 1']);
  });
  it('partie arrêtée : seules les questions répondues comptent', () => {
    const r = resultatQuiz(partie('note', [0], 3), '2026-12-22', null, 'dv');
    expect([r.total, r.interrompue]).toEqual([1, true]);
  });
  it('nom de fichier : date, heure, appareil', () =>
    expect(nomQuiz('2026-12-22', new Date(2026, 11, 22, 9, 5, 7), 'dv')).toBe('2026-12-22-090507-dv.json'));
  it("résumé pour l'IA : erreurs détaillées et notes ratées le plus souvent", () => {
    const a = resultatQuiz(partie('note', [2, 5, 9]), '2026-12-22', null, 'dv');
    const b = resultatQuiz({ ...partie('note', [2]), reprise: true }, '2026-12-23', null, 'dv');
    const t = resumeQuiz([a, b]);
    expect(t).toContain('22/12 · Quelle note ? · cases 0 à 5, naturelles, cordes 1 2 3 4 5 6 · 1/3');
    expect(t).toContain('corde de La (5e) case 3 = Do, répondu Ré');
    expect(t).toContain('(reprise des erreurs)');
    expect(t).toContain('Notes ratées le plus souvent : Do (2), Mi (1)');
  });
  it('résumé vide sans partie', () => expect(resumeQuiz([])).toBe(''));
});
