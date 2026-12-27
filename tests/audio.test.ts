import { describe, expect, it } from 'vitest';
import {
  choisirMime,
  extension,
  formatDuree,
  formatTaille,
  grouper,
  nomFichier,
  prisesExercice,
  type Prise,
} from '../src/lib/audio.ts';

const prise = (o: Partial<Prise>): Prise => ({
  id: 'x',
  profil: 'P',
  instrument: 'guitare-folk',
  seance: 'R2',
  num: 3,
  titre: 'R2 · 3. Riff',
  date: '2026-12-27T18:05:00.000Z',
  dureeS: 42,
  taille: 500000,
  mime: 'audio/webm;codecs=opus',
  ...o,
});

describe('format audio', () => {
  it('préfère Opus en WebM', () => expect(choisirMime(() => true)).toBe('audio/webm;codecs=opus'));
  it('se rabat sur ce que le navigateur sait faire', () =>
    expect(choisirMime((m) => m === 'audio/mp4')).toBe('audio/mp4'));
  it('rien de connu : laisse choisir le navigateur', () => expect(choisirMime(() => false)).toBe(''));
  it('extension de fichier', () => {
    expect(extension('audio/webm;codecs=opus')).toBe('webm');
    expect(extension('audio/ogg;codecs=opus')).toBe('ogg');
    expect(extension('audio/mp4')).toBe('m4a');
  });
});

describe('affichage', () => {
  it('durée en minutes:secondes', () => {
    expect(formatDuree(0)).toBe('0:00');
    expect(formatDuree(61.4)).toBe('1:01');
    expect(formatDuree(600)).toBe('10:00');
  });
  it('taille en Ko ou Mo', () => {
    expect(formatTaille(300)).toBe('1 Ko');
    expect(formatTaille(512000)).toBe('500 Ko');
    expect(formatTaille(5.25 * 1024 * 1024)).toBe('5,3 Mo');
    expect(formatTaille(10 * 1024 ** 3)).toBe('10,0 Go');
  });
  it('nom de fichier lisible', () => {
    const d = new Date('2026-12-27T18:05:00.000Z');
    const quand = `2026-12-27-${String(d.getHours()).padStart(2, '0')}05`;
    expect(nomFichier(prise({}))).toBe(`${quand}-R2-ex3.webm`);
    expect(nomFichier(prise({ seance: null, num: null }))).toBe(`${quand}-libre.webm`);
  });
});

describe('classement', () => {
  const index = [
    prise({ id: 'a', date: '2026-12-27T18:00:00Z' }),
    prise({ id: 'b', date: '2026-12-27T18:10:00Z' }),
    prise({ id: 'c', num: 1 }),
    prise({ id: 'd', profil: 'Autre' }),
    prise({ id: 'e', seance: null, num: null, date: '2026-12-28T10:00:00Z' }),
    prise({ id: 'f', seance: 'R1', date: '2026-12-20T10:00:00Z' }),
  ];
  it("prises d'un exercice, les plus récentes d'abord, sans les autres profils", () =>
    expect(prisesExercice(index, 'P', 'R2', 3).map((p) => p.id)).toEqual(['b', 'a']));
  it('groupes par séance, les libres à part', () => {
    const g = grouper(index, 'P');
    expect(g.map((x) => x.titre)).toEqual(['Enregistrements libres', 'Séance R2', 'Séance R1']);
    expect(g[1].prises.map((p) => p.id)).toEqual(['b', 'c', 'a']);
  });
});
