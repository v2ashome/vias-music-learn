// Mise en route d'un nouvel utilisateur : lecture du dépôt saisi, liens GitHub préremplis, messages d'erreur utiles.

export const DEPOT_DEFAUT = 'vias-music-learn-suivi';

export interface DepotSaisi {
  owner: string;
  repo: string;
}

const NOM = /^[A-Za-z0-9._-]+$/;

/**
 * Comprend ce que l'utilisateur colle dans le champ du dépôt : un lien GitHub complet
 * (https://github.com/compte/depot, avec ou sans .git, /tree/main…), « compte/depot »,
 * ou seulement le nom du dépôt. Renvoie null si ce n'est rien de tout ça.
 */
export function parseRepoInput(texte: string): DepotSaisi | null {
  let t = (texte || '').trim();
  if (!t) return null;
  const lien = /^(?:git@github\.com:|(?:https?:\/\/)?(?:www\.)?github\.com\/)/i.test(t);
  t = t.replace(/^git@github\.com:/i, '');
  t = t.replace(/^(?:https?:\/\/)?(?:www\.)?github\.com\//i, '');
  t = t.replace(/[?#].*$/, '').replace(/\/+$/, '');
  const morceaux = t.split('/').filter(Boolean);
  // Un lien peut continuer (/tree/main/Suivi…) ; une saisie à la main, non.
  if (morceaux.length === 0 || (!lien && morceaux.length > 2)) return null;
  const [a, b] = morceaux;
  const nettoie = (x: string) => x.replace(/\.git$/i, '');
  if (b !== undefined) {
    const owner = a;
    const repo = nettoie(b);
    return NOM.test(owner) && NOM.test(repo) ? { owner, repo } : null;
  }
  if (lien) return NOM.test(a) ? { owner: a, repo: '' } : null;
  const repo = nettoie(a);
  return NOM.test(repo) ? { owner: '', repo } : null;
}

/** Page GitHub de création de dépôt, avec le nom et la visibilité privée déjà choisis. */
export function urlNouveauDepot(nom = DEPOT_DEFAUT): string {
  const q = new URLSearchParams({
    name: nom,
    visibility: 'private',
    description: 'Suivi de mes cours (VIAS Music Learn)',
  });
  return `https://github.com/new?${q}`;
}

/**
 * Page GitHub de création de clé fine, préremplie : nom, description, durée (1 an),
 * droit « Contents : Read and write ». Le choix du dépôt reste à faire à la main.
 */
export function urlNouvelleCle(): string {
  const q = new URLSearchParams({
    name: 'VIAS Music Learn',
    description: "Appli VIAS Music Learn : lit et écrit le dépôt de suivi. Reste sur l'appareil.",
    expires_in: '366',
    contents: 'write',
  });
  return `https://github.com/settings/personal-access-tokens/new?${q}`;
}

/** Problèmes visibles avant même d'appeler GitHub. Renvoie le premier, ou ''. */
export function verifierSaisie(cfg: { owner: string; repo: string; token: string }): string {
  const owner = cfg.owner.trim();
  const repo = cfg.repo.trim();
  const token = cfg.token.trim();
  if (owner.includes('@')) return "Compte GitHub : mets ton nom d'utilisateur (ex. v2ashome), pas ton adresse e-mail.";
  if (owner && !NOM.test(owner)) return 'Compte GitHub : seulement le nom, sans espace ni lien (ex. v2ashome).';
  if (repo && !NOM.test(repo)) return `Dépôt : seulement le nom, sans espace (ex. ${DEPOT_DEFAUT}).`;
  if (/\s/.test(token)) return 'Clé : elle contient un espace ou un retour à la ligne. Recopie-la d’un seul bloc.';
  if (token && !/^(github_pat_|ghp_)/.test(token))
    return 'Clé : elle doit commencer par « github_pat_ ». Vérifie que tu as copié la clé, pas son nom.';
  return '';
}

/** Explique une erreur de connexion à GitHub en disant quoi corriger. */
export function messageErreur(e: unknown, cfg: { owner: string; repo: string }, enLigne = true): string {
  const err = e as { status?: number; message?: string; name?: string };
  const depot = `${cfg.owner}/${cfg.repo}`;
  if (!enLigne) return 'Pas de connexion : il en faut une pour joindre GitHub.';
  switch (err.status) {
    case 401:
      return "Clé refusée par GitHub : elle est incomplète, expirée ou supprimée. Crée une nouvelle clé (étape 3 de l'assistant) et colle-la en entier.";
    case 403:
      return "La clé n'a pas le droit d'écrire dans ce dépôt. Sur GitHub, dans les réglages de la clé, mets « Contents » sur « Read and write ».";
    case 404:
      return `Dépôt « ${depot} » introuvable avec cette clé. Vérifie l'orthographe du compte et du dépôt. S'ils sont justes, la clé n'a pas accès à ce dépôt : dans ses réglages sur GitHub, choisis « Only select repositories » et ajoute ${cfg.repo}.`;
    case 409:
      return 'Le dépôt est vide. Sur GitHub, ouvre-le et ajoute un fichier README (bouton « Add a README »), puis réessaie.';
  }
  if (err.name === 'TypeError') return 'Impossible de joindre GitHub. Vérifie ta connexion et réessaie.';
  return err.message || 'Erreur inconnue.';
}
