import { afterEach, describe, expect, it, vi } from 'vitest';
import { b64decode, b64encode, GitHubError, makeClient } from '../src/lib/github.js';

describe('base64 UTF-8', () => {
  it('garde accents, symboles et emojis', () => {
    const t = 'Séance « R1 » · Mi♭ 🎸\n';
    expect(b64decode(b64encode(t))).toBe(t);
  });
  it('lit le base64 coupé en lignes renvoyé par GitHub', () => {
    const b = b64encode('x'.repeat(200));
    expect(b64decode(b.replace(/(.{60})/g, '$1\n'))).toBe('x'.repeat(200));
  });
  it('gère un gros fichier (pas de dépassement de pile)', () => {
    const t = 'é'.repeat(300000);
    expect(b64decode(b64encode(t))).toBe(t);
  });
});

describe('makeClient', () => {
  afterEach(() => vi.unstubAllGlobals());
  const reply = (status: number, body: unknown) =>
    Promise.resolve({ status, ok: status < 400, statusText: 'x', json: () => Promise.resolve(body) });
  const gh = () => makeClient({ owner: 'o', repo: 'r', token: 'T' });

  it('lit un fichier et envoie la clé seulement à api.github.com', async () => {
    const f = vi.fn((..._a: any[]) => reply(200, { content: b64encode('{"id":"R1"}'), sha: 'abc' }));
    vi.stubGlobal('fetch', f);
    expect(await gh().readFile('Suivi/séance.json')).toEqual({ text: '{"id":"R1"}', sha: 'abc' });
    const [url, init] = f.mock.calls[0] as [string, RequestInit & { headers: Record<string, string> }];
    expect(url).toBe('https://api.github.com/repos/o/r/contents/Suivi/s%C3%A9ance.json?ref=main');
    expect(init.headers.Authorization).toBe('Bearer T');
    expect(init.cache).toBe('no-store');
  });

  it('renvoie null ou [] si le fichier ou le dossier manque', async () => {
    vi.stubGlobal('fetch', () => reply(404, {}));
    expect(await gh().readFile('a')).toBeNull();
    expect(await gh().listDir('d')).toEqual([]);
  });

  it('envoie le sha pour remplacer un fichier, pas pour en créer un', async () => {
    const f = vi.fn((..._a: any[]) => reply(201, {}));
    vi.stubGlobal('fetch', f);
    await gh().writeFile('a.json', 'é', 'm');
    await gh().writeFile('a.json', 'é', 'm', 's1');
    const b1 = JSON.parse(f.mock.calls[0][1].body as string);
    const b2 = JSON.parse(f.mock.calls[1][1].body as string);
    expect(b1).toEqual({ message: 'm', content: b64encode('é'), branch: 'main' });
    expect(b2.sha).toBe('s1');
    expect(f.mock.calls[0][1].method).toBe('PUT');
  });

  it('lève une GitHubError avec le statut et le message de GitHub', async () => {
    vi.stubGlobal('fetch', () => reply(401, { message: 'Bad credentials' }));
    await expect(gh().readFile('a')).rejects.toMatchObject({ status: 401, message: 'Bad credentials' });
    await expect(gh().readFile('a')).rejects.toBeInstanceOf(GitHubError);
  });

  it('signale un dépôt inaccessible', async () => {
    vi.stubGlobal('fetch', () => reply(404, {}));
    await expect(gh().checkAccess()).rejects.toMatchObject({ status: 404 });
  });

  it('lit un dépôt vide (409) comme un dossier vide, mais pas une écriture refusée', async () => {
    vi.stubGlobal('fetch', () => reply(409, { message: 'Git Repository is empty.' }));
    expect(await gh().readFile('Suivi/profil.json')).toBeNull();
    expect(await gh().listDir('Suivi')).toEqual([]);
    await expect(gh().writeFile('a', 'x', 'm')).rejects.toMatchObject({ status: 409 });
  });
});
