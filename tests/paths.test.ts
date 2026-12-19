import { describe, expect, it } from 'vitest';
import { instrumentPaths, profilPath, slugify } from '../src/lib/paths.ts';

describe('chemins du dépôt de suivi', () => {
  it('profil.json à la racine du dossier', () => {
    expect(profilPath('Suivi')).toBe('Suivi/profil.json');
    expect(profilPath('/Suivi/')).toBe('Suivi/profil.json');
    expect(profilPath('')).toBe('Suivi/profil.json');
  });
  it('un dossier par instrument', () => {
    const P = instrumentPaths('Suivi', 'guitare-folk');
    expect(P.seance).toBe('Suivi/guitare-folk/seance-prochaine.json');
    expect(P.debriefs).toBe('Suivi/guitare-folk/debriefs');
    expect(P.retours).toBe('Suivi/guitare-folk/retours');
    expect(P.etat).toBe('Suivi/guitare-folk/etat-actuel.md');
    expect(P.journal).toBe('Suivi/guitare-folk/journal.md');
    expect(P.enCours).toBe('Suivi/guitare-folk/en-cours.json');
  });
  it('identifiant de dossier lisible et sûr', () => {
    expect(slugify('Guitare folk')).toBe('guitare-folk');
    expect(slugify('  Basse électrique (5 cordes) ')).toBe('basse-electrique-5-cordes');
    expect(slugify('Piano / Clavier')).toBe('piano-clavier');
    expect(slugify('../../.git')).toBe('git');
    expect(slugify('???')).toBe('instrument');
  });
});
