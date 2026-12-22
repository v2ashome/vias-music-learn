// Accès au dépôt de suivi via l'API REST de GitHub (aucun git côté appareil).

const API = 'https://api.github.com';

export function b64encode(text) {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export function b64decode(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function makeClient({ owner, repo, token, branch = 'main' }) {
  const base = `${API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token}`,
    'X-GitHub-Api-Version': '2022-11-28',
  };

  async function call(url, init = {}) {
    const res = await fetch(url, { ...init, headers: { ...headers, ...(init.headers || {}) }, cache: 'no-store' });
    if (res.status === 404) return null;
    // Dépôt vide (aucun commit) : rien à lire, comme un fichier absent.
    if (res.status === 409 && !init.method) return null;
    if (!res.ok) {
      let msg = res.statusText;
      try {
        msg = (await res.json()).message || msg;
      } catch {
        /* rien */
      }
      throw new GitHubError(res.status, msg);
    }
    return res.json();
  }

  const enc = (path) => path.split('/').map(encodeURIComponent).join('/');

  return {
    async checkAccess() {
      const r = await call(base);
      if (!r) throw new GitHubError(404, 'Dépôt introuvable ou clé sans accès à ce dépôt');
      return r;
    },
    /** Lit un fichier texte. Renvoie { text, sha } ou null s'il n'existe pas. */
    async readFile(path) {
      const r = await call(`${base}/contents/${enc(path)}?ref=${branch}`);
      if (!r || Array.isArray(r)) return null;
      return { text: b64decode(r.content || ''), sha: r.sha };
    },
    /** Liste un dossier. Renvoie [{ name, path, sha, type }] ou [] s'il n'existe pas. */
    async listDir(path) {
      const r = await call(`${base}/contents/${enc(path)}?ref=${branch}`);
      return Array.isArray(r) ? r.map(({ name, path, sha, type }) => ({ name, path, sha, type })) : [];
    },
    /** Crée (ou remplace si sha est donné) un fichier texte. */
    async writeFile(path, text, message, sha) {
      const body = { message, content: b64encode(text), branch };
      if (sha) body.sha = sha;
      return call(`${base}/contents/${enc(path)}`, { method: 'PUT', body: JSON.stringify(body) });
    },
  };
}
