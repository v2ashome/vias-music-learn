<script>
  import { app, go, save, profil, inst, nouveauProfil, configDefaut, choisirProfil } from '../lib/store.svelte.ts';
  import { sync, testConnection, net } from '../lib/sync.svelte.ts';
  import { abandonSession } from '../lib/session.ts';

  // Profil modifié : le profil actif, ou un nouveau profil pas encore enregistré.
  let nouveau = $state(!profil());
  const base = () => (nouveau ? configDefaut() : { ...configDefaut(), ...profil()?.config });
  let cfg = $state(base());
  let msg = $state('');
  let ok = $state(false);
  let busy = $state(false);

  function startNew() {
    nouveau = true;
    cfg = configDefaut();
    msg = '';
  }

  async function connect() {
    busy = true;
    msg = '';
    try {
      const clean = { ...cfg, token: cfg.token.trim(), owner: cfg.owner.trim(), repo: cfg.repo.trim() };
      const name = await testConnection(clean);
      if (nouveau) {
        const p = nouveauProfil(clean);
        app.root.profils.push(p);
        app.root.profilActif = p.id;
        nouveau = false;
      } else {
        const p = profil();
        if (p) {
          // Changer de dépôt ou de dossier repart d'une copie locale vide.
          if (p.config.repo !== clean.repo || p.config.owner !== clean.owner || p.config.dossier !== clean.dossier) {
            p.par = {};
            p.instruments = [];
            p.instrument = null;
            p.profilTrouve = false;
          }
          p.config = clean;
        }
      }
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

  function removeProfile() {
    const p = profil();
    if (!p) return;
    const waiting = p.outbox.length;
    const txt = waiting
      ? `${waiting} envoi(s) en attente seront perdus. Retirer quand même ce profil de cet appareil ?`
      : "Retirer ce profil de cet appareil ? Rien n'est effacé dans le dépôt.";
    if (!confirm(txt)) return;
    app.root.profils = app.root.profils.filter((x) => x.id !== p.id);
    app.root.profilActif = app.root.profils[0]?.id ?? null;
    save();
    nouveau = !profil();
    cfg = base();
  }

  function setPref(k, v) {
    app.root.prefs[k] = v;
    save();
  }
</script>

<main class="main">
  <h1>Réglages</h1>

  {#if app.root.profils.length > 1 && !nouveau}
    <div class="row" style="flex-wrap: wrap; gap: 8px">
      {#each app.root.profils as p (p.id)}
        <button
          class="btn sm"
          class:outline={p.id === app.root.profilActif}
          onclick={() => {
            choisirProfil(p.id);
            go('reglages');
            cfg = base();
            msg = '';
          }}
        >
          {p.nom || p.config.repo}
        </button>
      {/each}
    </div>
  {/if}

  <div class="card stack">
    <div style="font-weight: 600">
      {nouveau ? 'Nouveau profil' : `Dépôt de suivi${profil()?.nom ? ` de ${profil()?.nom}` : ''}`}
    </div>
    <label class="stack" style="gap: 6px">
      Compte GitHub<input type="text" bind:value={cfg.owner} autocomplete="off" />
    </label>
    <label class="stack" style="gap: 6px">Dépôt<input type="text" bind:value={cfg.repo} autocomplete="off" /></label>
    <label class="stack" style="gap: 6px">
      Dossier du suivi dans le dépôt<input type="text" bind:value={cfg.dossier} autocomplete="off" />
    </label>
    <label class="stack" style="gap: 6px">
      Clé d'accès
      <input type="password" bind:value={cfg.token} autocomplete="off" placeholder="github_pat_…" />
    </label>
    <p class="quiet small" style="margin: 0">
      La clé reste sur cet appareil uniquement. Elle n'est jamais envoyée ailleurs que chez GitHub. Un profil par
      personne, chacun avec son propre dépôt privé et sa clé.
    </p>
    <button class="btn primary" onclick={connect} disabled={busy || !cfg.token || !cfg.owner || !cfg.repo}>
      Relier et synchroniser
    </button>
    {#if msg}<div class="small" style="color: {ok ? 'var(--ok)' : 'var(--bad)'}">{msg}</div>{/if}
    <div class="row" style="gap: 8px; flex-wrap: wrap">
      {#if nouveau && profil()}
        <button
          class="btn sm"
          onclick={() => {
            nouveau = false;
            cfg = base();
            msg = '';
          }}
        >
          Annuler
        </button>
      {:else if !nouveau}
        <button class="btn sm" onclick={startNew}>Ajouter un profil</button>
        <button class="btn sm" style="color: var(--bad); border-color: var(--bad)" onclick={removeProfile}>
          Retirer ce profil de l'appareil
        </button>
      {/if}
    </div>
  </div>

  <div class="card stack">
    <div style="font-weight: 600">Affichage</div>
    <div class="row">
      <span style="flex: 1">Thème</span>
      <button
        class="btn sm"
        class:outline={app.root.prefs.theme === 'sombre'}
        onclick={() => setPref('theme', 'sombre')}
      >
        Sombre
      </button>
      <button class="btn sm" class:outline={app.root.prefs.theme === 'clair'} onclick={() => setPref('theme', 'clair')}>
        Clair
      </button>
    </div>
    <label class="row">
      <span style="flex: 1">Taille des tablatures</span>
      <select
        style="width: auto"
        value={app.root.prefs.tabSize}
        onchange={(ev) => setPref('tabSize', ev.currentTarget.value)}
      >
        <option value="petit">Petite</option><option value="normal">Normale</option><option value="grand">
          Grande
        </option><option value="tres-grand">Très grande</option>
      </select>
    </label>
  </div>

  {#if inst()?.current}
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
  <p class="quiet small">Appareil : {app.root.device} · version {__APP_VERSION__}</p>
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
