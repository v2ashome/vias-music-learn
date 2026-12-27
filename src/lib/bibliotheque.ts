// Bibliothèque de morceaux : bibliothèque.json (prof) et propositions de l'élève (appli). Fonctions pures, testées.
import { slugify } from './paths.ts';
import { MESURES } from './metronome.js';
import type { Bibliotheque, Morceau, PropositionMorceau } from './types.ts';

export const STATUTS = {
  'en-cours': 'En cours',
  'a-apprendre': 'À apprendre',
  acquis: 'Acquis',
} as const;

const texte = (v: unknown) => typeof v === 'string' && v.trim() !== '';
const nombre = (v: unknown) => typeof v === 'number' && Number.isFinite(v);
const valeurs = (v: unknown) =>
  v === undefined ||
  (!!v && typeof v === 'object' && !Array.isArray(v) && Object.values(v).every((x) => texte(x) || nombre(x)));

/** Problèmes de bibliotheque.json, en français ; [] si tout va bien. */
export function checkBibliotheque(v: unknown): string[] {
  const pb: string[] = [];
  const b = v as Bibliotheque;
  if (!b || typeof b !== 'object') return ['Ce n’est pas un objet JSON.'];
  if (b.format !== 1) pb.push('« format » doit valoir 1.');
  if (!Array.isArray(b.morceaux)) return [...pb, '« morceaux » doit être une liste.'];
  const ids = new Set<string>();
  b.morceaux.forEach((m: Morceau, k) => {
    const nom = texte(m?.titre) ? `« ${m.titre} »` : `morceau ${k + 1}`;
    if (!m || typeof m !== 'object') return pb.push(`Morceau ${k + 1} : ce n’est pas un objet.`);
    if (!texte(m.id) || !/^[a-z0-9-]+$/.test(m.id))
      pb.push(`${nom} : « id » manquant ou invalide (minuscules, chiffres, tirets).`);
    else if (ids.has(m.id)) pb.push(`${nom} : l'id « ${m.id} » est déjà utilisé.`);
    else ids.add(m.id);
    if (!texte(m.titre)) pb.push(`Morceau ${k + 1} : « titre » manquant.`);
    if (!texte(m.artiste)) pb.push(`${nom} : « artiste » manquant.`);
    if (!(m.statut in STATUTS)) pb.push(`${nom} : « statut » doit être a-apprendre, en-cours ou acquis.`);
    if (m.tempo_bpm !== undefined && !(nombre(m.tempo_bpm) && m.tempo_bpm >= 20 && m.tempo_bpm <= 300))
      pb.push(`${nom} : « tempo_bpm » doit être un nombre entre 20 et 300.`);
    if (m.mesure !== undefined && !MESURES.includes(m.mesure))
      pb.push(`${nom} : « mesure » doit être l'une de ${MESURES.join(', ')}.`);
    if (m.passages !== undefined) {
      if (!Array.isArray(m.passages)) pb.push(`${nom} : « passages » doit être une liste.`);
      else
        m.passages.forEach((p, j) => {
          if (!texte(p?.titre)) pb.push(`${nom}, passage ${j + 1} : « titre » manquant.`);
          if (p?.tempo_bpm !== undefined && !(nombre(p.tempo_bpm) && p.tempo_bpm >= 20 && p.tempo_bpm <= 300))
            pb.push(`${nom}, passage ${j + 1} : « tempo_bpm » doit être un nombre entre 20 et 300.`);
        });
    }
    if (m.son !== undefined) {
      if (!m.son || !texte(m.son.appareil)) pb.push(`${nom} : « son.appareil » manquant.`);
      else {
        if (!valeurs(m.son.reglages)) pb.push(`${nom} : « son.reglages » doit associer un nom à une valeur.`);
        if (m.son.effets !== undefined && !Array.isArray(m.son.effets))
          pb.push(`${nom} : « son.effets » doit être une liste.`);
        else
          (m.son.effets ?? []).forEach((e, j) => {
            if (!texte(e?.nom)) pb.push(`${nom}, effet ${j + 1} : « nom » manquant.`);
            else if (!valeurs(e.reglages))
              pb.push(`${nom}, effet « ${e.nom} » : « reglages » doit associer un nom à une valeur.`);
          });
      }
    }
  });
  return pb;
}

/** Lit bibliotheque.json : la bibliothèque, ou ses problèmes. */
export function lireBibliotheque(text: string): { b: Bibliotheque | null; erreurs: string[] } {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch (e) {
    return { b: null, erreurs: [`JSON invalide (${(e as Error).message}).`] };
  }
  const erreurs = checkBibliotheque(v);
  return { b: erreurs.length ? null : (v as Bibliotheque), erreurs };
}

/** Morceaux par statut (en cours, à apprendre, acquis), triés par titre ; filtre facultatif par instrument. */
export function parStatut(b: Bibliotheque | null, instrument?: string | null) {
  const liste = (b?.morceaux ?? []).filter((m) => !instrument || !m.instrument || m.instrument === instrument);
  return (Object.keys(STATUTS) as Morceau['statut'][])
    .map((s) => ({
      statut: s,
      titre: STATUTS[s],
      morceaux: liste.filter((m) => m.statut === s).sort((a, b) => a.titre.localeCompare(b.titre, 'fr')),
    }))
    .filter((g) => g.morceaux.length);
}

export const nomProposition = (date: string, titre: string, appareil: string) =>
  `${date}-${slugify(titre)}-${appareil}.json`;

export function proposition(
  champs: { titre: string; artiste: string; source: string; souhait: string },
  date: string,
  instrument: string | null,
  appareil: string,
): PropositionMorceau {
  return {
    format: 1,
    type: 'proposition-morceau',
    date,
    appareil,
    titre: champs.titre.trim(),
    artiste: champs.artiste.trim(),
    instrument,
    source: champs.source.trim(),
    souhait: champs.souhait.trim(),
  };
}

/** Propositions auxquelles le prof n'a pas encore répondu (aucun morceau ne cite leur nom de fichier). */
export function propositionsEnAttente(
  props: Record<string, PropositionMorceau | null>,
  b: Bibliotheque | null,
): { nom: string; p: PropositionMorceau }[] {
  const traitees = new Set((b?.morceaux ?? []).map((m) => m.proposition).filter(Boolean));
  return Object.entries(props)
    .filter((e): e is [string, PropositionMorceau] => !!e[1] && !traitees.has(e[0]))
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([nom, p]) => ({ nom, p }));
}

const norme = (t: string) => t.toLocaleLowerCase('fr').replace(/\s+/g, ' ').trim();
const cle = (m: Morceau) => `${norme(m.titre)}|${norme(m.artiste)}`;

/** Les autres versions d'un morceau : même titre et même artiste, pour un autre instrument. */
export function autresVersions(b: Bibliotheque | null, m: Morceau): Morceau[] {
  return (b?.morceaux ?? []).filter((x) => x.id !== m.id && cle(x) === cle(m));
}
