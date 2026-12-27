import { describe, expect, it } from 'vitest';
import {
  autresVersions,
  checkBibliotheque,
  lireBibliotheque,
  nomProposition,
  parStatut,
  proposition,
  propositionsEnAttente,
} from '../src/lib/bibliotheque.ts';
import type { Bibliotheque, Morceau } from '../src/lib/types.ts';

const m = (o: Partial<Morceau>): Morceau => ({ id: 'm', titre: 'Titre', artiste: 'Artiste', statut: 'en-cours', ...o });
const bib = (...morceaux: Morceau[]): Bibliotheque => ({ format: 1, morceaux });

describe('checkBibliotheque', () => {
  it('accepte une bibliothèque minimale et une complète', () => {
    expect(checkBibliotheque(bib())).toEqual([]);
    expect(
      checkBibliotheque(
        bib(
          m({
            tempo_bpm: 118,
            mesure: '4/4',
            passages: [{ titre: 'Riff', tab: 'G|--2--', tempo_bpm: 60 }],
            son: {
              appareil: 'Boss Katana:Go',
              reglages: { Gain: '20', Bass: 50 },
              effets: [{ nom: 'Reverb', reglages: { Level: '10' } }, { nom: 'Booster' }],
            },
          }),
        ),
      ),
    ).toEqual([]);
  });
  it('signale les champs obligatoires', () => {
    const pb = checkBibliotheque(bib({ id: 'Mauvais Id', titre: '', artiste: '', statut: 'fini' } as never));
    expect(pb.join(' ')).toMatch(/id/);
    expect(pb.join(' ')).toMatch(/titre/);
    expect(pb.join(' ')).toMatch(/artiste/);
    expect(pb.join(' ')).toMatch(/statut/);
  });
  it('refuse deux fois le même id', () =>
    expect(checkBibliotheque(bib(m({}), m({ titre: 'Autre' })))).toEqual(["« Autre » : l'id « m » est déjà utilisé."]));
  it('vérifie tempo, mesure, passages et son', () => {
    const pb = checkBibliotheque(
      bib(
        m({
          tempo_bpm: 500,
          mesure: '9/8',
          passages: [{ titre: '' }],
          son: { appareil: 'Katana', reglages: { Gain: { x: 1 } } as never, effets: [{ nom: '' }] },
        }),
      ),
    );
    expect(pb).toHaveLength(5);
  });
  it('son sans appareil', () =>
    expect(checkBibliotheque(bib(m({ son: {} as never })))).toEqual(['« Titre » : « son.appareil » manquant.']));
  it('format et liste obligatoires', () => {
    expect(checkBibliotheque({ format: 2, morceaux: [] })).toEqual(['« format » doit valoir 1.']);
    expect(checkBibliotheque({ format: 1 })).toEqual(['« morceaux » doit être une liste.']);
  });
  it('lit le texte du fichier', () => {
    expect(lireBibliotheque('{').erreurs[0]).toMatch(/JSON invalide/);
    expect(lireBibliotheque(JSON.stringify(bib(m({})))).b?.morceaux).toHaveLength(1);
  });
});

describe('affichage', () => {
  it('regroupe par statut (en cours, à apprendre, acquis), trie par titre', () => {
    const g = parStatut(
      bib(
        m({ id: 'b', titre: 'Zèbre' }),
        m({ id: 'a', titre: 'Ange' }),
        m({ id: 'c', statut: 'acquis' }),
        m({ id: 'd', statut: 'a-apprendre', instrument: 'strat' }),
      ),
    );
    expect(g.map((x) => x.titre)).toEqual(['En cours', 'À apprendre', 'Acquis']);
    expect(g[0].morceaux.map((x) => x.titre)).toEqual(['Ange', 'Zèbre']);
  });
  it('filtre par instrument (les morceaux sans instrument valent pour tous)', () => {
    const g = parStatut(bib(m({ id: 'a' }), m({ id: 'b', instrument: 'strat' })), 'folk');
    expect(g.flatMap((x) => x.morceaux.map((y) => y.id))).toEqual(['a']);
  });
  it('bibliothèque absente : rien', () => expect(parStatut(null)).toEqual([]));
});

describe('propositions', () => {
  const p = proposition(
    { titre: ' Dream On ', artiste: 'Aerosmith', source: '', souhait: ' intro ' },
    '2026-12-27',
    'strat',
    'dv',
  );
  it('nettoie la saisie', () => {
    expect([p.titre, p.souhait, p.type]).toEqual(['Dream On', 'intro', 'proposition-morceau']);
    expect(nomProposition('2026-12-27', 'Dream On', 'dv')).toBe('2026-12-27-dream-on-dv.json');
  });
  it('reste en attente tant que le prof ne cite pas le fichier', () => {
    const props = { '2026-12-27-dream-on-dv.json': p, 'x.json': null };
    expect(propositionsEnAttente(props, null).map((x) => x.nom)).toEqual(['2026-12-27-dream-on-dv.json']);
    expect(propositionsEnAttente(props, bib(m({ proposition: '2026-12-27-dream-on-dv.json' })))).toEqual([]);
  });
});

describe('versions', () => {
  it("retrouve la version d'un autre instrument (même titre et artiste)", () => {
    const folk = m({ id: 'e', titre: 'Everytime', artiste: 'Britney Spears', instrument: 'folk' });
    const elec = m({ id: 'e-el', titre: 'everytime ', artiste: 'Britney  Spears', instrument: 'strat' });
    const autre = m({ id: 'x', titre: 'Autre', instrument: 'strat' });
    expect(autresVersions(bib(folk, elec, autre), folk).map((x) => x.id)).toEqual(['e-el']);
    expect(autresVersions(bib(autre), autre)).toEqual([]);
  });
});
