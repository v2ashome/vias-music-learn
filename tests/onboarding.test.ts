import { describe, expect, it } from 'vitest';
import {
  DEPOT_DEFAUT,
  messageErreur,
  parseRepoInput,
  urlNouveauDepot,
  urlNouvelleCle,
  verifierSaisie,
} from '../src/lib/onboarding.ts';

describe('parseRepoInput', () => {
  const attendu = { owner: 'v2ashome', repo: 'vias-music-learn-suivi' };
  it.each([
    'https://github.com/v2ashome/vias-music-learn-suivi',
    'https://github.com/v2ashome/vias-music-learn-suivi/',
    'https://github.com/v2ashome/vias-music-learn-suivi.git',
    'http://www.github.com/v2ashome/vias-music-learn-suivi?tab=readme',
    'github.com/v2ashome/vias-music-learn-suivi',
    'https://github.com/v2ashome/vias-music-learn-suivi/tree/main/Suivi',
    'git@github.com:v2ashome/vias-music-learn-suivi.git',
    '  v2ashome/vias-music-learn-suivi  ',
  ])('comprend « %s »', (texte) => {
    expect(parseRepoInput(texte)).toEqual(attendu);
  });
  it('accepte le nom du dépôt seul', () => {
    expect(parseRepoInput('vias-music-learn-suivi')).toEqual({ owner: '', repo: 'vias-music-learn-suivi' });
  });
  it('comprend un lien vers le compte seul', () => {
    expect(parseRepoInput('https://github.com/v2ashome')).toEqual({ owner: 'v2ashome', repo: '' });
  });
  it.each(['', '   ', 'mon dépôt', 'a/b/c', 'https://gitlab.com/a/b'])('refuse « %s »', (texte) => {
    expect(parseRepoInput(texte)).toBeNull();
  });
});

describe('liens GitHub préremplis', () => {
  it('nouveau dépôt : nom par défaut et privé', () => {
    const u = new URL(urlNouveauDepot());
    expect(u.origin + u.pathname).toBe('https://github.com/new');
    expect(u.searchParams.get('name')).toBe(DEPOT_DEFAUT);
    expect(u.searchParams.get('visibility')).toBe('private');
  });
  it('nouvelle clé : 1 an, Contents en écriture, nom court', () => {
    const u = new URL(urlNouvelleCle());
    expect(u.origin + u.pathname).toBe('https://github.com/settings/personal-access-tokens/new');
    expect(u.searchParams.get('expires_in')).toBe('366');
    expect(u.searchParams.get('contents')).toBe('write');
    expect(u.searchParams.get('name')!.length).toBeLessThanOrEqual(40);
  });
});

describe('verifierSaisie', () => {
  const ok = { owner: 'v2ashome', repo: DEPOT_DEFAUT, token: 'github_pat_ABC' };
  it('laisse passer une saisie correcte', () => expect(verifierSaisie(ok)).toBe(''));
  it("repère une adresse e-mail à la place du nom d'utilisateur", () =>
    expect(verifierSaisie({ ...ok, owner: 'moi@exemple.fr' })).toMatch(/pas ton adresse e-mail/));
  it('repère un espace dans le dépôt', () => expect(verifierSaisie({ ...ok, repo: 'mon depot' })).toMatch(/Dépôt/));
  it('repère une clé coupée en deux', () =>
    expect(verifierSaisie({ ...ok, token: 'github_pat_A BC' })).toMatch(/espace/));
  it("repère autre chose qu'une clé", () => expect(verifierSaisie({ ...ok, token: 'VIAS' })).toMatch(/github_pat_/));
});

describe('messageErreur', () => {
  const cfg = { owner: 'v2ashome', repo: DEPOT_DEFAUT };
  it('401 : clé expirée ou incomplète', () => expect(messageErreur({ status: 401 }, cfg)).toMatch(/expirée/));
  it("404 : nomme le dépôt et l'accès de la clé", () => {
    const m = messageErreur({ status: 404 }, cfg);
    expect(m).toContain('v2ashome/vias-music-learn-suivi');
    expect(m).toContain('Only select repositories');
  });
  it("403 : droit d'écriture manquant", () => expect(messageErreur({ status: 403 }, cfg)).toMatch(/Read and write/));
  it('409 : dépôt vide', () => expect(messageErreur({ status: 409 }, cfg)).toMatch(/README/));
  it('hors ligne', () => expect(messageErreur({}, cfg, false)).toMatch(/connexion/));
  it('réseau injoignable', () =>
    expect(messageErreur(new TypeError('Failed to fetch'), cfg)).toMatch(/joindre GitHub/));
});
