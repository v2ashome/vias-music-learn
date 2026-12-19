<script>
  import { app, go, profil, choisirProfil, choisirInstrument } from '../lib/store.svelte.ts';
  import { ecrireProfil, sync, net, configured } from '../lib/sync.svelte.ts';
  import { slugify } from '../lib/paths.ts';

  const p = $derived(profil());
  let nom = $state('');
  let detail = $state('');
  let busy = $state(false);
  let msg = $state('');

  async function ajouter() {
    if (!p) return;
    const id = slugify(nom);
    if (p.instruments.some((i) => i.id === id)) {
      msg = 'Cet instrument existe déjà.';
      return;
    }
    busy = true;
    msg = '';
    try {
      const instruments = [
        ...p.instruments,
        { id, nom: nom.trim(), ...(detail.trim() ? { detail: detail.trim() } : {}) },
      ];
      await ecrireProfil(p, { format: 2, nom: p.nom, instruments });
      nom = '';
      detail = '';
      choisirInstrument(id);
      await sync();
    } catch (e) {
      msg = navigator.onLine ? e.message : 'Il faut une connexion pour ajouter un instrument.';
    } finally {
      busy = false;
    }
  }
</script>

<main class="main">
  <h1>Profils et instruments</h1>
  {#each app.root.profils as pr (pr.id)}
    <div class="card stack" style="gap: 10px">
      <div class="row between">
        <span style="font-weight: 600">{pr.nom || pr.config.repo}</span>
        {#if pr.id !== app.root.profilActif}
          <button class="btn sm" onclick={() => choisirProfil(pr.id)}>Choisir</button>
        {/if}
      </div>
      {#if pr.id === app.root.profilActif}
        {#each pr.instruments as i (i.id)}
          <button
            class="btn"
            class:outline={i.id === pr.instrument}
            style="justify-content: flex-start; text-align: left"
            onclick={() => choisirInstrument(i.id)}
          >
            <span style="flex: 1">
              {i.nom}{#if i.detail}<span class="quiet small"> · {i.detail}</span>{/if}
            </span>
            {#if i.id === pr.instrument}<span class="small" style="color: var(--accent)">actif</span>{/if}
          </button>
        {:else}
          <p class="quiet small" style="margin: 0">Pas encore d'instrument.</p>
        {/each}
      {:else}
        <p class="quiet small" style="margin: 0">
          {pr.instruments.map((i) => i.nom).join(' · ') || 'Pas encore synchronisé'}
        </p>
      {/if}
    </div>
  {/each}

  {#if p && configured(p) && p.profilTrouve}
    <div class="card stack">
      <div style="font-weight: 600">Ajouter un instrument à {p.nom || 'ce profil'}</div>
      <label class="stack" style="gap: 6px">
        Instrument<input type="text" bind:value={nom} placeholder="Guitare électrique" autocomplete="off" />
      </label>
      <label class="stack" style="gap: 6px">
        Précision (facultatif)<input type="text" bind:value={detail} placeholder="Squier Stratocaster, Katana:Go" />
      </label>
      <p class="quiet small" style="margin: 0">
        Chaque instrument a son propre suivi : séances, bilans, journal et progression.
      </p>
      <button class="btn primary" onclick={ajouter} disabled={busy || !nom.trim() || !net.online}>Ajouter</button>
      {#if msg}<div class="small" style="color: var(--bad)">{msg}</div>{/if}
    </div>
  {/if}
</main>
<nav class="bar">
  <button class="btn" onclick={() => go('reglages')}>Ajouter un profil</button>
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
