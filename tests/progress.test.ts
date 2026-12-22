import { describe, expect, it } from 'vitest';
import { evolution, progression } from '../src/lib/progress.ts';
import type { Debrief } from '../src/lib/types.ts';

const deb = (date: string, seance: string, extra: Partial<Debrief> = {}): Debrief => ({
  format: 1,
  seance,
  instrument: null,
  date,
  appareil: 'a',
  debut: `${date}T18:00:00Z`,
  fin: `${date}T18:20:00Z`,
  duree_reelle_min: 20,
  ressenti: { fatigue: 3, tension: 2, note: '' },
  douleur_poignet_main_avant_bras: false,
  exercices: [],
  questions: [],
  ...extra,
});
const ex = (titre: string, mesure_valeur: number | null, tempo: number | null, extra = {}) => ({
  num: 1,
  titre,
  duree_prevue_min: 4,
  duree_jouee_min: 4.5,
  debrief: '',
  ...(mesure_valeur !== undefined ? { mesure: 'Changements en 1 min', mesure_valeur } : {}),
  difficulte_ajoutee: false,
  metronome: { utilise: tempo !== null, tempo_bpm: tempo, preregle_bpm: 60 },
  ...extra,
});

describe('progression', () => {
  const list = [
    deb('2026-12-21', 'R2', {
      exercices: [ex('Mim / Lam', 14, 64, { difficulte_ajoutee: true })],
      questions: [{ question: 'q', reponse_donnee: 'mi', reponse_attendue: 'Mi' }],
    }),
    deb('2026-12-20', 'R1', {
      exercices: [ex('Mim / Lam', 9, null), ex('Araignée', null, 60)],
      questions: [
        { question: 'q', reponse_donnee: 'Do', reponse_attendue: 'Do' },
        { question: 'q', reponse_donnee: '', reponse_attendue: 'La' },
      ],
      douleur_poignet_main_avant_bras: true,
    }),
  ];
  const pr = progression(list, new Date('2026-12-21T21:00:00'));

  it('compte séances, minutes et série', () => {
    expect(pr.seances).toBe(2);
    expect(pr.minutes).toBe(14); // 4,5 + 4,5 + 4,5 min chronométrées
    expect(pr.serie).toBe(2);
    expect(pr.derniere).toBe('2026-12-21');
  });
  it("suit chaque exercice dans l'ordre des séances", () => {
    const m = pr.exercices.find((e) => e.titre === 'Mim / Lam')!;
    expect(m.fois).toBe(2);
    expect(m.mesures.map((p) => p.valeur)).toEqual([9, 14]);
    expect(m.tempos.map((p) => p.valeur)).toEqual([64]);
    expect(m.difficultesAjoutees).toBe(1);
    expect(pr.exercices.find((e) => e.titre === 'Araignée')!.mesures).toEqual([]);
  });
  it('compte les notes justes sans tenir compte de la casse ni des questions sans réponse', () => {
    expect(pr.notes).toEqual({ justes: 2, total: 2 });
  });
  it('temps de pratique = temps chronométré, même si duree_reelle_min est faussée (cas réel de R1)', () => {
    const r1 = deb('2026-12-21', 'R1', {
      debut: '2026-12-18T17:52:23.692Z',
      duree_reelle_min: 4437,
      exercices: [3, 6, 4, 2, 3].map((m, i) => ex(`Ex ${i}`, null, null, { duree_jouee_min: m })),
    });
    expect(progression([r1]).minutes).toBe(18);
  });
  it('compte les passages : refait = 2, sauté = 0', () => {
    const p = progression([
      deb('2026-12-22', 'R3', {
        exercices: [
          ex('Mim / Lam', null, null, { passages: 2 }),
          ex('Araignée', null, null, { passages: 0, duree_jouee_min: 0 }),
        ],
      }),
    ]);
    expect(p.exercices.map((e) => [e.titre, e.fois])).toEqual([
      ['Mim / Lam', 2],
      ['Araignée', 0],
    ]);
  });
  it('affiche les exercices de la dernière séance en premier, dans leur ordre', () => {
    expect(pr.exercices.map((e) => e.titre)).toEqual(['Mim / Lam', 'Araignée']);
  });
  it('relève les douleurs', () => {
    expect(pr.douleurs).toEqual(['2026-12-20']);
  });
  it('fonctionne sans aucun débrief', () => {
    expect(progression([])).toMatchObject({ seances: 0, minutes: 0, serie: 0, derniere: null, exercices: [] });
  });
});

describe('evolution', () => {
  it('écart entre la première et la dernière valeur', () => {
    expect(
      evolution([
        { date: '', seance: '', valeur: 9 },
        { date: '', seance: '', valeur: 14 },
      ]),
    ).toBe(5);
    expect(evolution([{ date: '', seance: '', valeur: 9 }])).toBeNull();
  });
});
