import { describe, expect, it } from 'vitest';
import { appendJournal, buildPrompt, MANUEL_URL, parseReply } from '../src/lib/ia.ts';

const seance = {
  format: 1,
  id: 'R2',
  titre: 'Séance R2',
  exercices: [{ num: 1, titre: 'A', cordes: 'Mi', frettes: '1-4', doigts: '1-4', duree_min: 3, objectif: 'net' }],
};

describe('buildPrompt', () => {
  const base = {
    nom: 'Vianney',
    instrument: 'Guitare folk',
    etatMd: '# État\n```\ne|--0--\n```',
    journalMd: '',
    seance: null,
    debriefs: [],
    dernierBilan: '',
  };
  it('donne le rôle, le lien du manuel et le format de réponse', () => {
    const t = buildPrompt(base);
    expect(t).toContain('professeur de Guitare folk de Vianney');
    expect(t).toContain(MANUEL_URL);
    for (const s of ['BILAN', 'SEANCE', 'ETAT', 'JOURNAL', 'FIN']) expect(t).toContain(`=== ${s} ===`);
  });
  it('ajoute le résumé du quiz du manche quand il y en a un', () => {
    const t = buildPrompt({ ...base, quiz: '- 22/12 · Quelle note ? · 7/10' });
    expect(t).toContain('## Quiz des notes sur le manche (depuis ton dernier bilan)');
    expect(t).toContain('- 22/12 · Quelle note ? · 7/10');
    expect(buildPrompt(base)).not.toContain('Quiz des notes');
  });
  it('donne la bibliothèque et les propositions en attente', () => {
    const t = buildPrompt({
      ...base,
      bibliotheque: { format: 1, morceaux: [{ id: 'a', titre: 'Riff', artiste: 'Bowie', statut: 'en-cours' }] },
      propositions: [
        {
          nom: '2026-12-27-dream-on-dv.json',
          p: {
            format: 1,
            type: 'proposition-morceau',
            date: '2026-12-27',
            appareil: 'dv',
            titre: 'Dream On',
            artiste: 'Aerosmith',
            instrument: null,
            source: 'https://exemple.org/tab',
            souhait: 'intro',
          },
        },
      ],
    });
    expect(t).toContain('## Bibliothèque de morceaux');
    expect(t).toContain('"titre": "Riff"');
    expect(t).toContain('- Dream On (Aerosmith) : intro [proposition : 2026-12-27-dream-on-dv.json]');
    expect(buildPrompt(base)).not.toContain('## Bibliothèque');
  });
  it('entoure les fichiers de quatre accents graves pour garder leurs tablatures', () => {
    expect(buildPrompt(base)).toContain('````markdown\n# État\n```\ne|--0--\n```\n````');
  });
  it('premier contact sans suivi : faire connaissance, pas de bilan', () => {
    expect(buildPrompt({ ...base, etatMd: '' })).toContain('premier contact');
  });
  it("n'envoie que la fin d'un long journal", () => {
    const journalMd = Array.from({ length: 10 }, (_, i) => `- **0${i}/12/2026 — R${i}** — ok`).join('\n');
    const t = buildPrompt({ ...base, journalMd });
    expect(t).toContain('R9');
    expect(t).not.toContain('R3**');
  });
});

describe('parseReply', () => {
  it('lit et vérifie le bloc BIBLIOTHEQUE', () => {
    const b = { format: 1, morceaux: [{ id: 'riff', titre: 'Riff', artiste: 'Bowie', statut: 'en-cours' }] };
    const ok = parseReply(`=== BIBLIOTHÈQUE ===\n\`\`\`json\n${JSON.stringify(b)}\n\`\`\`\n=== FIN ===`);
    expect(ok.erreurs).toEqual([]);
    expect(ok.bibliotheque?.morceaux[0].id).toBe('riff');
    const ko = parseReply(
      `=== BIBLIOTHEQUE ===\n${JSON.stringify({ format: 1, morceaux: [{ id: 'x' }] })}\n=== FIN ===`,
    );
    expect(ko.bibliotheque).toBeUndefined();
    expect(ko.erreurs[0]).toMatch(/^Bibliothèque : /);
  });
  const reponse = [
    'Très bon débrief ! Voici la suite.',
    '',
    '=== BILAN ===',
    '## Bilan de R1',
    '```',
    'e|--0--|',
    '```',
    '=== SEANCE ===',
    '```json',
    JSON.stringify(seance, null, 2),
    '```',
    '=== ÉTAT ===',
    '# État actuel',
    '=== JOURNAL ===',
    '- **20/12/2026 — R1** — Ressenti : fatigue 3/5.',
    '=== FIN ===',
    'Bonne séance !',
  ].join('\n');

  it('lit les quatre livrables, même avec des blocs de code dedans', () => {
    const r = parseReply(reponse);
    expect(r.erreurs).toEqual([]);
    expect(r.bilan).toBe('## Bilan de R1\n```\ne|--0--|\n```\n');
    expect(r.seance?.id).toBe('R2');
    expect(r.etat).toBe('# État actuel\n');
    expect(r.journal).toBe('- **20/12/2026 — R1** — Ressenti : fatigue 3/5.');
  });
  it('tolère les fins de ligne Windows et les repères en gras', () => {
    const r = parseReply(reponse.replace('=== SEANCE ===', '**=== SEANCE ===**').replace(/\n/g, '\r\n'));
    expect(r.seance?.id).toBe('R2');
  });
  it('explique une séance invalide au lieu de la garder', () => {
    const r = parseReply('=== SEANCE ===\n{"id": "R2", "exercices": [ {"num": 1} ]}\n=== FIN ===');
    expect(r.seance).toBeUndefined();
    expect(r.erreurs[0]).toMatch(/^Séance : Exercice 1 : il manque « titre »/);
  });
  it('signale un JSON cassé', () => {
    expect(parseReply('=== SEANCE ===\n{"id": "R2",}\n').erreurs[0]).toMatch(/pas du JSON valide/);
  });
  it('signale une réponse sans repères', () => {
    expect(parseReply('Voici ta séance : ...').erreurs[0]).toMatch(/Aucun repère/);
  });
  it('accepte une réponse partielle (séance seule)', () => {
    const r = parseReply(`=== SEANCE ===\n${JSON.stringify(seance)}`);
    expect(r.seance?.id).toBe('R2');
    expect(r.bilan).toBeUndefined();
  });
});

describe('appendJournal', () => {
  it('ajoute une entrée en bas', () => {
    expect(appendJournal('# Journal\n\n- a\n\n', '- b')).toBe('# Journal\n\n- a\n- b\n');
    expect(appendJournal('', '- b')).toBe('- b\n');
  });
});
