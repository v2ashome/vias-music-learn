import { describe, expect, it } from 'vitest';
import { exemplesJson } from './manuel.ts';
import { REQUIRED_FIELDS } from '../src/lib/debrief.ts';
import { buildDebrief } from '../src/lib/debrief.ts';
import { checkSeance, parseProfil } from '../src/lib/validate.ts';

describe('MANUEL-IA.md', () => {
  it('contient des exemples JSON valides (profil, séance et débrief)', () => {
    expect(exemplesJson).toHaveLength(3);
    for (const j of exemplesJson) expect(() => JSON.parse(j)).not.toThrow();
  });

  const objets = exemplesJson.map((j) => JSON.parse(j));
  const profil = exemplesJson.find((j) => JSON.parse(j).instruments)!;
  const seance = objets.find((o) => o.exercices && o.id);
  const debriefExemple = objets.find((o) => o.seance && o.exercices);

  it("donne un profil d'exemple que l'appli sait lire", () => {
    const p = parseProfil(profil);
    expect(p?.instruments.length).toBe(JSON.parse(profil).instruments.length);
  });

  it("donne une séance d'exemple acceptée par l'appli", () => {
    expect(checkSeance(seance)).toEqual([]);
  });

  it("décrit le format copier/coller que l'appli sait lire", async () => {
    const { readFileSync } = await import('node:fs');
    const md = readFileSync(new URL('../MANUEL-IA.md', import.meta.url), 'utf8');
    for (const s of ['BILAN', 'SEANCE', 'ETAT', 'JOURNAL', 'FIN']) expect(md).toContain(`=== ${s} ===`);
  });

  it("donne une séance d'exemple complète", () => {
    expect(seance.format).toBe(1);
    for (const e of seance.exercices) {
      for (const champ of ['num', 'titre', ...REQUIRED_FIELDS])
        expect(e[champ], `${champ} (ex. ${e.num})`).toBeDefined();
    }
  });

  it("décrit le débrief tel que l'appli le produit", () => {
    const current = {
      exIndex: 0,
      timer: { left: 0, endAt: null },
      seanceId: seance.id,
      debut: '2026-12-19T18:00:00.000Z',
      ressenti: { fatigue: 3, tension: 2, note: '' },
      douleur: false,
      exercices: seance.exercices.map(() => ({
        joueS: 240,
        texte: 'ok',
        mesure: '14',
        difficulte: false,
        metro: { used: true, lastBpm: 64, mesure: '4/4' },
      })),
      questions: [{ reponse: 'Do' }],
    };
    const d = buildDebrief({
      seance,
      current,
      device: 'ab12',
      date: '2026-12-19',
      fin: new Date('2026-12-19T18:18:00.000Z'),
    });
    // Toutes les clés montrées dans le manuel existent dans le vrai débrief.
    for (const k of Object.keys(debriefExemple)) expect(d, k).toHaveProperty(k);
    const exManuel = debriefExemple.exercices[0];
    const exAppli = d.exercices.find((e) => e.num === exManuel.num)!;
    expect(Object.keys(exAppli).sort()).toEqual(Object.keys(exManuel).sort());
    expect(Object.keys(exAppli.metronome).sort()).toEqual(Object.keys(exManuel.metronome).sort());
    expect(Object.keys(d.questions[0]).sort()).toEqual(Object.keys(debriefExemple.questions[0]).sort());
  });
});
