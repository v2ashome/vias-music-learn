<script>
  import { go, profil, choisirInstrument } from '../lib/store.svelte.ts';
  import { ecrireProfil, sync, net } from '../lib/sync.svelte.ts';
  import { slugify } from '../lib/paths.ts';

  let nom = $state('');
  let instrument = $state('');
  let detail = $state('');
  let busy = $state(false);
  let msg = $state('');

  async function creer() {
    const p = profil();
    if (!p) return;
    busy = true;
    msg = '';
    try {
      const id = slugify(instrument);
      await ecrireProfil(p, {
        format: 2,
        nom: nom.trim(),
        instruments: [{ id, nom: instrument.trim(), ...(detail.trim() ? { detail: detail.trim() } : {}) }],
      });
      choisirInstrument(id);
      await sync();
    } catch (e) {
      msg = navigator.onLine ? e.message : 'Il faut une connexion pour créer le profil.';
    } finally {
      busy = false;
    }
  }
</script>

<main class="main">
  <h1>Ton profil</h1>
  <div class="card stack">
    <label class="stack" style="gap: 6px">Prénom<input type="text" bind:value={nom} autocomplete="given-name" /></label>
    <label class="stack" style="gap: 6px">
      Premier instrument<input type="text" bind:value={instrument} placeholder="Guitare folk" autocomplete="off" />
    </label>
    <label class="stack" style="gap: 6px">
      Précision (facultatif)<input type="text" bind:value={detail} placeholder="Modèle, médiator ou doigts…" />
    </label>
    <p class="quiet small" style="margin: 0">
      Ensuite, utilise « Préparer avec mon IA » sur l'accueil : ton IA fera connaissance avec toi et écrira ta première
      séance.
    </p>
    <button class="btn primary" onclick={creer} disabled={busy || !nom.trim() || !instrument.trim() || !net.online}>
      Créer
    </button>
    {#if msg}<div class="small" style="color: var(--bad)">{msg}</div>{/if}
  </div>
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
