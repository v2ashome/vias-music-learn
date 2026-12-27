// Chemins des fichiers dans le dépôt de suivi (format 2 : un dossier par instrument).

export const DOSSIER_DEFAUT = 'Suivi';

const clean = (d: string) => (d || DOSSIER_DEFAUT).replace(/^\/+|\/+$/g, '');

export function profilPath(dossier: string): string {
  return `${clean(dossier)}/profil.json`;
}

/** Bibliothèque de morceaux, commune aux instruments du profil. */
export function bibliothequePaths(dossier: string) {
  return {
    fichier: `${clean(dossier)}/bibliotheque.json`,
    propositions: `${clean(dossier)}/bibliotheque/propositions`,
  };
}

export function instrumentPaths(dossier: string, instrumentId: string) {
  const base = `${clean(dossier)}/${instrumentId}`;
  return {
    base,
    seance: `${base}/seance-prochaine.json`,
    journal: `${base}/journal.md`,
    etat: `${base}/etat-actuel.md`,
    retours: `${base}/retours`,
    debriefs: `${base}/debriefs`,
    enCours: `${base}/en-cours.json`,
    quiz: `${base}/quiz`,
  };
}

/** Identifiant de dossier à partir d'un nom : « Guitare folk » → « guitare-folk ». */
export function slugify(nom: string): string {
  return (
    nom
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'instrument'
  );
}
