// Préparation du message pour l'IA et enregistrement de sa réponse dans le dépôt.
import { save, profil, instrument, inst, today } from './store.svelte.ts';
import { sync } from './sync.svelte.ts';
import { bibliothequePaths, instrumentPaths } from './paths.ts';
import { findRetour } from './debrief.ts';
import { buildPrompt, appendJournal, type Reponse } from './ia.ts';
import type { Debrief } from './types.ts';
import { resumeQuiz } from './manche.ts';
import { propositionsEnAttente } from './bibliotheque.ts';
import { quizDepuis, quizInstrument } from './quiz-suivi.ts';

/** Débriefs sans bilan du prof, du plus ancien au plus récent. */
export function debriefsSansBilan(): Debrief[] {
  const d = inst();
  if (!d) return [];
  const noms = Object.keys(d.retours);
  return Object.keys(d.debriefs)
    .sort()
    .map((n) => d.debriefs[n].d)
    .filter((x): x is Debrief => !!x && !findRetour(noms, x.seance));
}

export function promptActuel(): string {
  const p = profil();
  const i = instrument();
  const d = inst();
  if (!p || !i || !d) return '';
  const noms = Object.keys(d.retours).sort();
  const dernier = noms.at(-1);
  return buildPrompt({
    nom: p.nom,
    instrument: i.detail ? `${i.nom} (${i.detail})` : i.nom,
    etatMd: d.etatMd,
    journalMd: d.journalMd,
    seance: d.seance,
    debriefs: debriefsSansBilan(),
    dernierBilan: dernier ? d.retours[dernier].text : '',
    quiz: resumeQuiz(quizDepuis(quizInstrument(), dernier ?? null)),
    bibliotheque: p.biblio?.b ?? null,
    propositions: propositionsEnAttente(
      Object.fromEntries(Object.entries(p.propositions ?? {}).map(([n, v]) => [n, v.p])),
      p.biblio?.b ?? null,
    ),
  });
}

/** Ce qui sera écrit, pour l'afficher avant d'enregistrer. */
export function planEnregistrement(r: Reponse) {
  const d = inst();
  const aCommenter = debriefsSansBilan();
  const seanceBilan = aCommenter.at(-1)?.seance ?? null;
  const erreurs = [...r.erreurs];
  const avertissements: string[] = [];
  if (r.seance && d) {
    const joues = new Set(
      Object.values(d.debriefs)
        .map((x) => x.d?.seance)
        .filter(Boolean),
    );
    if (joues.has(r.seance.id))
      erreurs.push(`La séance « ${r.seance.id} » a déjà été jouée : demande à l'IA un nouvel id (R2, R3…).`);
  }
  if (r.bilan && !seanceBilan) avertissements.push("Bilan ignoré : aucun débrief n'attend de bilan.");
  return {
    bilan: r.bilan && seanceBilan ? { nom: `${today()}-${seanceBilan}.md`, seance: seanceBilan } : null,
    seance: r.seance ?? null,
    etat: !!r.etat,
    journal: !!r.journal,
    bibliotheque: r.bibliotheque ?? null,
    erreurs,
    avertissements,
  };
}

/** Met les fichiers en file d'envoi, met à jour la copie locale et synchronise. */
export async function enregistrer(r: Reponse) {
  const p = profil();
  const d = inst();
  if (!p || !p.instrument || !d) return;
  const plan = planEnregistrement(r);
  if (plan.erreurs.length) throw new Error(plan.erreurs[0]);
  const P = instrumentPaths(p.config.dossier, p.instrument);
  const via = " (via l'appli, réponse de l'IA)";
  if (plan.bilan && r.bilan) {
    const path = `${P.retours}/${plan.bilan.nom}`;
    p.outbox.push({ path, text: r.bilan, message: `Bilan ${plan.bilan.seance}${via}`, mode: 'remplacer' });
    d.retours[plan.bilan.nom] = { text: r.bilan, sha: '' };
  }
  if (r.etat) {
    p.outbox.push({ path: P.etat, text: r.etat, message: `État du suivi mis à jour${via}`, mode: 'remplacer' });
    d.etatMd = r.etat;
  }
  if (r.journal) {
    p.outbox.push({ path: P.journal, text: r.journal, message: `Journal${via}`, mode: 'ajouter' });
    d.journalMd = appendJournal(d.journalMd, r.journal);
  }
  if (r.seance) {
    const text = JSON.stringify(r.seance, null, 2) + '\n';
    p.outbox.push({ path: P.seance, text, message: `Séance ${r.seance.id}${via}`, mode: 'remplacer' });
    d.seance = r.seance;
  }
  if (r.bibliotheque) {
    const text = JSON.stringify(r.bibliotheque, null, 2) + '\n';
    const path = bibliothequePaths(p.config.dossier).fichier;
    p.outbox.push({ path, text, message: `Bibliothèque de morceaux${via}`, mode: 'remplacer' });
    p.biblio = { b: r.bibliotheque, erreurs: [] };
  }
  save();
  await sync();
}
