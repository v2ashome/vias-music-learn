import { describe, expect, it } from 'vitest';
import { checkSeance, parseProfil } from '../src/lib/validate.ts';

const ex = { num: 1, titre: 'A', cordes: 'Mi', frettes: '1-4', doigts: '1-4', duree_min: 3, objectif: 'net' };

describe('checkSeance', () => {
  it('accepte une séance complète', () => {
    expect(checkSeance({ format: 1, id: 'R2', exercices: [ex], questions: [{ question: 'q', reponse: 'r' }] })).toEqual(
      [],
    );
  });
  it('signale chaque champ obligatoire manquant', () => {
    const pb = checkSeance({ id: 'R2', exercices: [{ ...ex, doigts: '', objectif: undefined }] });
    expect(pb).toEqual(['Exercice 1 : il manque « doigts ».', 'Exercice 1 : il manque « objectif ».']);
  });
  it('refuse une séance sans id ni exercice', () => {
    expect(checkSeance({ exercices: [] })).toHaveLength(2);
    expect(checkSeance('texte')).toHaveLength(1);
    expect(checkSeance(null)).toHaveLength(1);
  });
  it('vérifie le métronome et les questions', () => {
    const pb = checkSeance({
      id: 'R2',
      exercices: [{ ...ex, metronome: { bpm: 900, mesure: '4/3' } }],
      questions: [{ question: 'q' }],
    });
    expect(pb).toHaveLength(3);
  });
});

describe('parseProfil', () => {
  it('lit le profil et ses instruments', () => {
    const p = parseProfil(
      JSON.stringify({
        format: 2,
        nom: 'Vianney',
        instruments: [{ id: 'guitare-folk', nom: 'Guitare folk', detail: 'Ibanez' }],
      }),
    );
    expect(p).toEqual({
      format: 2,
      nom: 'Vianney',
      instruments: [{ id: 'guitare-folk', nom: 'Guitare folk', detail: 'Ibanez' }],
    });
  });
  it("écarte un identifiant d'instrument dangereux", () => {
    const p = parseProfil(JSON.stringify({ nom: 'x', instruments: [{ id: '../autre' }, { id: 'ok' }] }));
    expect(p?.instruments.map((i) => i.id)).toEqual(['ok']);
  });
  it('renvoie null si le fichier est inutilisable', () => {
    expect(parseProfil('{')).toBeNull();
    expect(parseProfil('{"nom":"x"}')).toBeNull();
  });
});
