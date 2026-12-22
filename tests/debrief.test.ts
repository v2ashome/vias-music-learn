import { describe, expect, it } from 'vitest';
import type { Seance, SeanceEnCours } from '../src/lib/types.ts';
import { buildDebrief, debriefName, dureeSeance, findRetour, INTERRUPTION_MIN } from '../src/lib/debrief.ts';

const champs = { cordes: 'Mi', frettes: '1', doigts: '1', objectif: 'net' };
const seance: Seance = {
  format: 1,
  id: 'R2',
  instrument: 'Guitare folk',
  exercices: [
    { num: 1, titre: 'A', duree_min: 3, ...champs },
    { num: 2, titre: 'B', duree_min: 4, ...champs, mesure: 'Changements propres en 1 min', metronome: { bpm: 60 } },
  ],
  questions: [
    { question: 'Q1', reponse: 'Do' },
    { question: 'Q2', reponse: 'Mi' },
  ],
};
const current: SeanceEnCours = {
  exIndex: 0,
  timer: { left: 0, endAt: null },
  seanceId: 'R2',
  debut: '2026-12-20T18:00:00.000Z',
  ressenti: { fatigue: 2, tension: 4, note: 'tendu' },
  douleur: true,
  exercices: [
    {
      num: 1,
      joueS: 200,
      texte: 'net',
      mesure: '',
      difficulte: true,
      metro: { used: false, lastBpm: 70, mesure: '4/4' },
    },
    { num: 2, joueS: 0, texte: '', mesure: '', difficulte: false, metro: { used: true, lastBpm: 66, mesure: '3/4' } },
  ],
  questions: [{ reponse: 'Do' }],
};
const build = () =>
  buildDebrief({ seance, current, device: 'x9y8', date: '2026-12-20', fin: new Date('2026-12-20T18:21:40.000Z') });

describe('buildDebrief', () => {
  it("reprend la séance, l'appareil et calcule la durée réelle", () => {
    const d = build();
    expect(d).toMatchObject({
      format: 1,
      seance: 'R2',
      instrument: 'Guitare folk',
      date: '2026-12-20',
      appareil: 'x9y8',
      duree_reelle_min: 22,
    });
    expect(d.douleur_poignet_main_avant_bras).toBe(true);
    expect(d.ressenti.note).toBe('tendu');
  });

  it('compte les passages, et en déduit un pour les anciennes séances en cours', () => {
    const c2 = { ...current, exercices: [{ ...current.exercices[0], passages: 2 }, current.exercices[1]] };
    const d = buildDebrief({ seance, current: c2, device: 'a', date: 'd', fin: new Date() });
    expect(d.exercices.map((e) => e.passages)).toEqual([2, 0]);
    expect(build().exercices.map((e) => e.passages)).toEqual([1, 0]);
  });

  it('arrondit le temps joué au dixième de minute', () => {
    expect(build().exercices[0].duree_jouee_min).toBe(3.3);
  });

  it("n'ajoute la mesure que si le prof en a demandé une, vide = null", () => {
    const [a, b] = build().exercices;
    expect(a).not.toHaveProperty('mesure');
    expect(b.mesure_valeur).toBeNull();
  });

  it('ne note le tempo que si le métronome a servi', () => {
    const [a, b] = build().exercices;
    expect(a.metronome).toEqual({ utilise: false, tempo_bpm: null, mesure: '4/4', preregle_bpm: null });
    expect(b.metronome).toEqual({ utilise: true, tempo_bpm: 66, mesure: '3/4', preregle_bpm: 60 });
  });

  it('garde les questions sans réponse', () => {
    expect(build().questions[1]).toEqual({ question: 'Q2', reponse_donnee: '', reponse_attendue: 'Mi' });
  });

  it('accepte une séance sans instrument ni questions', () => {
    const d = buildDebrief({
      seance: { ...seance, instrument: undefined, questions: undefined },
      current,
      device: 'a',
      date: 'd',
      fin: new Date(),
    });
    expect(d.instrument).toBeNull();
    expect(d.questions).toEqual([]);
  });
});

describe('durée de la séance', () => {
  const fin = new Date('2026-12-21T19:49:04Z');
  const ouverte = { ...current, debut: '2026-12-18T17:52:23Z' };
  it("compte depuis le premier exercice lancé, pas depuis l'ouverture", () => {
    const c = { ...ouverte, premierDemarrage: '2026-12-21T19:25:00Z' };
    const d = buildDebrief({ seance, current: c, device: 'a', date: '2026-12-21', fin });
    expect(d.duree_reelle_min).toBe(24);
    expect(d.debut).toBe('2026-12-21T19:25:00Z');
  });
  it('séance interrompue (reprise un autre jour) : garde le temps chronométré', () => {
    expect(dureeSeance({ ...ouverte, premierDemarrage: '2026-12-19T10:00:00Z' }, fin).minutes).toBe(3);
  });
  it('séance commencée avant la 2.4 sans premier démarrage noté : pas de durée de plusieurs jours', () => {
    expect(dureeSeance(ouverte, fin).minutes).toBeLessThan(INTERRUPTION_MIN);
  });
});

describe('debriefName', () => {
  it('suit le format du dépôt de suivi', () => {
    expect(debriefName('2026-12-20', 'R2', 'x9y8')).toBe('2026-12-20-R2-x9y8.json');
  });
});

describe('findRetour', () => {
  it('prend le plus récent retour de la bonne séance', () => {
    const names = ['2026-12-19-R1.md', '2026-12-21-R1.md', '2026-12-20-R2.md'];
    expect(findRetour(names, 'R1')).toBe('2026-12-21-R1.md');
  });
  it('ne confond pas R1 et R11', () => {
    expect(findRetour(['2026-12-30-R11.md'], 'R1')).toBeNull();
  });
  it('renvoie null sans retour', () => {
    expect(findRetour([], 'R1')).toBeNull();
  });
});
