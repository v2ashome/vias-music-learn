<script>
  import { app, go, save } from '../lib/store.svelte.js';
  import { sync, testConnection, net } from '../lib/sync.svelte.js';
  import { abandonSession } from '../lib/session.js';

  let cfg = $state({ ...app.data.config });
  let msg = $state('');
  let ok = $state(false);
  let busy = $state(false);

  async function connect() {
    busy = true;
    msg = '';
    try {
      const name = await testConnection(cfg);
      app.data.config = { ...cfg, token: cfg.token.trim() };
      save();
      ok = true;
      msg = `Relié à ${name}. Récupération du suivi…`;
      await sync();
      msg = net.error || `Relié à ${name}. Suivi à jour sur cet appareil.`;
    } catch (e) {
      ok = false;
      msg = !navigator.onLine
        ? 'Il faut une connexion pour relier le dépôt la première fois.'
        : e.status === 401
          ? 'Clé refusée : vérifie-la (copiée en entier, pas expirée).'
          : e.message;
    } finally {
      busy = false;
    }
  }
  function setPref(k, v) {
    app.data.prefs[k] = v;
    save();
  }
</script>

<main class="main">
  <h1>Réglages</h1>

  <div class="card stack">
    <div style="font-weight: 600">Dépôt de suivi</div>
    <label class="stack" style="gap: 6px">
      Compte GitHub<input type="text" bind:value={cfg.owner} autocomplete="off" />
    </label>
    <label class="stack" style="gap: 6px">Dépôt<input type="text" bind:value={cfg.repo} autocomplete="off" /></label>
    <label class="stack" style="gap: 6px">
      Clé d'accès
      <input type="password" bind:value={cfg.token} autocomplete="off" placeholder="github_pat_…" />
    </label>
    <p class="quiet small" style="margin: 0">
      La clé reste sur cet appareil uniquement. Elle n'est jamais envoyée ailleurs que chez GitHub.
    </p>
    <button class="btn primary" onclick={connect} disabled={busy || !cfg.token}>Relier et synchroniser</button>
    {#if msg}<div class="small" style="color: {ok ? 'var(--ok)' : 'var(--bad)'}">{msg}</div>{/if}
  </div>

  <div class="card stack">
    <div style="font-weight: 600">Affichage</div>
    <div class="row">
      <span style="flex: 1">Thème</span>
      <button
        class="btn sm"
        class:outline={app.data.prefs.theme === 'sombre'}
        onclick={() => setPref('theme', 'sombre')}
      >
        Sombre
      </button>
      <button class="btn sm" class:outline={app.data.prefs.theme === 'clair'} onclick={() => setPref('theme', 'clair')}>
        Clair
      </button>
    </div>
    <label class="row">
      <span style="flex: 1">Taille des tablatures</span>
      <select
        style="width: auto"
        value={app.data.prefs.tabSize}
        onchange={(ev) => setPref('tabSize', ev.currentTarget.value)}
      >
        <option value="petit">Petite</option><option value="normal">Normale</option><option value="grand">
          Grande
        </option><option value="tres-grand">Très grande</option>
      </select>
    </label>
  </div>

  {#if app.data.current}
    <div class="card stack">
      <div style="font-weight: 600">Séance en cours</div>
      <p class="quiet small" style="margin: 0">
        Abandonner efface la séance commencée sur cet appareil, sans rien envoyer.
      </p>
      <button
        class="btn sm"
        style="color: var(--bad); border-color: var(--bad)"
        onclick={() => {
          if (confirm('Abandonner la séance en cours ?')) abandonSession();
        }}
      >
        Abandonner la séance
      </button>
    </div>
  {/if}
  <p class="quiet small">Appareil : {app.data.device} · version {__APP_VERSION__}</p>
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
