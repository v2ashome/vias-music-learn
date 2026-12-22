// Résultats du quiz du manche : envoi dans le dépôt de suivi, sélection pour le message à l'IA.
import { app, save, profil, inst, instrument, today } from './store.svelte.ts';
import { sync } from './sync.svelte.ts';
import { instrumentPaths } from './paths.ts';
import { nomQuiz, resultatQuiz, type Partie } from './manche.ts';
import type { ResultatQuiz } from './types.ts';

/** Met la partie dans la file d'envoi (elle part dès qu'il y a du réseau) et la garde en local. */
export function enregistrerQuiz(partie: Partie): ResultatQuiz | null {
  const p = profil();
  const d = inst();
  if (!p || !p.instrument || !d || partie.reponses.length === 0) return null;
  const date = today();
  const r = resultatQuiz(partie, date, instrument()?.nom ?? null, app.root.device);
  const nom = nomQuiz(date, partie.fin, app.root.device);
  p.outbox.push({
    path: `${instrumentPaths(p.config.dossier, p.instrument).quiz}/${nom}`,
    text: JSON.stringify(r, null, 2) + '\n',
    message: `Quiz du manche ${r.justes}/${r.total} (VIAS Music Learn)`,
    mode: 'creer',
  });
  d.quiz = { ...(d.quiz ?? {}), [nom]: { sha: '', q: r } };
  save();
  sync();
  return r;
}

/**
 * Parties à montrer au prof : celles jouées depuis le dernier bilan (le nom d'un bilan commence par sa date),
 * les plus récentes d'abord limitées à `max`, puis remises dans l'ordre.
 */
export function quizDepuis(parties: ResultatQuiz[], dernierBilan: string | null, max = 12): ResultatQuiz[] {
  const depuis = dernierBilan?.match(/^\d{4}-\d{2}-\d{2}/)?.[0] ?? '';
  return parties
    .filter((q) => q.date >= depuis)
    .sort((a, b) => a.fin.localeCompare(b.fin))
    .slice(-max);
}

export function quizInstrument(): ResultatQuiz[] {
  const d = inst();
  return Object.values(d?.quiz ?? {})
    .map((x) => x.q)
    .filter((x): x is ResultatQuiz => !!x && x.type === 'quiz-manche' && Array.isArray(x.reponses));
}
