import { describe, expect, it } from 'vitest';
import { action, checkManche, doute, plage } from '../src/lib/presentation.ts';
import { checkSeance } from '../src/lib/validate.ts';
import { secondesChrono } from '../src/lib/session.ts';
import type { ExerciceSeance } from '../src/lib/types.ts';

const base: ExerciceSeance = {
  num: 1,
  titre: 'Mim ↔ Lam',
  cordes: 'toutes',
  frettes: '1 et 2',
  doigts: 'index, majeur, annulaire',
  duree_min: 2,
  objectif: 'Relâcher entre deux accords.',
};
const accords = {
  etapes: [
    { nom: 'Mim', doigts: { majeur: [5, 2], annulaire: [4, 2], index: null } },
    { nom: 'Lam', doigts: { majeur: [4, 2], annulaire: [3, 2], index: [2, 1] }, muettes: [6] },
  ],
};

describe('plage', () => {
  it('part du sillet quand les doigts restent près', () => {
    expect(plage(accords as never)).toEqual([1, 3]);
  });
  it('suit les doigts plus haut sur le manche', () => {
    expect(plage({ etapes: [{ nom: '5', doigts: { index: [4, 5], auriculaire: [4, 8] } }] } as never)).toEqual([5, 8]);
  });
  it('garde les cases données par le prof', () => {
    expect(plage({ cases: [2, 4], etapes: [] } as never)).toEqual([2, 4]);
  });
  it('dessine 3 cases si aucun doigt ne se pose', () => {
    expect(plage({ etapes: [{ nom: '0', doigts: { index: null } }] } as never)).toEqual([1, 3]);
  });
});

describe('textes', () => {
  it("l'action remplace la consigne ; « Un doute ? » montre le détail", () => {
    const e = {
      ...base,
      action: 'Un coup, tu changes.',
      doute: 'Relâche pour changer.',
      consigne: 'Ancienne consigne',
    };
    expect(action(e)).toBe('Un coup, tu changes.');
    expect(doute(e)).toEqual(['Relâche pour changer.']);
    expect(doute({ ...e, doute: undefined })).toEqual(['Ancienne consigne']);
  });
  it('une séance de l’ancien format affiche sa consigne en action', () => {
    expect(action({ ...base, consigne: 'Joue lentement.' })).toBe('Joue lentement.');
    expect(doute({ ...base, consigne: 'Joue lentement.' })).toEqual([]);
    expect(action(base)).toBe(base.objectif);
  });
});

describe('checkManche', () => {
  it('accepte un changement d’accords et un riff sur une corde', () => {
    expect(checkManche(accords, 'Ex')).toEqual([]);
    expect(
      checkManche(
        {
          corde: 3,
          pas_ms: 800,
          etapes: [
            { nom: '2', doigts: { index: [3, 2] } },
            { nom: '0', doigts: { index: null } },
          ],
        },
        'Ex',
      ),
    ).toEqual([]);
  });
  it('signale ce qui ne va pas, en français', () => {
    const err = checkManche(
      { corde: 7, pas_ms: 50, cases: [1, 9], etapes: [{ doigts: { pouce: [1, 1], index: [0, 2] }, muettes: ['6'] }] },
      'Exercice 2',
    );
    expect(err.join('\n')).toMatch(/corde/);
    expect(err.join('\n')).toMatch(/pas_ms/);
    expect(err.join('\n')).toMatch(/cases/);
    expect(err.join('\n')).toMatch(/il manque « nom »/);
    expect(err.join('\n')).toMatch(/doigt inconnu « pouce »/);
    expect(err.join('\n')).toMatch(/« index » = \[corde/);
    expect(err.join('\n')).toMatch(/muettes/);
    expect(checkManche({ etapes: [] }, 'E')).toHaveLength(1);
    expect(checkManche({ cases: [1, 3], etapes: [{ nom: 'x', doigts: { index: [2, 5] } }] }, 'E')[0]).toMatch(/hors/);
  });
  it('checkSeance vérifie les nouveaux champs', () => {
    expect(
      checkSeance({ id: 'R4', exercices: [{ ...base, action: 'Joue.', doute: 'Détail', manche: accords }] }),
    ).toEqual([]);
    expect(checkSeance({ id: 'R4', exercices: [{ ...base, action: 3, manche: 'non' }] })).toHaveLength(2);
  });
});

describe('chrono', () => {
  it('ajoute le temps en cours au temps déjà compté, sans jamais s’arrêter', () => {
    const t = { left: 0, endAt: null, startedAt: 1000, ecoule: 30 };
    expect(secondesChrono(t, 1000 + 3600_000)).toBe(3630);
    expect(secondesChrono({ ...t, startedAt: null }, 99999)).toBe(30);
  });
});
