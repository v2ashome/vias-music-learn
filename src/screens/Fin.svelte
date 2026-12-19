<script>
  import { go, inst, profil } from '../lib/store.svelte.ts';
  import { net } from '../lib/sync.svelte.ts';
  const last = $derived(inst()?.sent.at(-1));
  const waiting = $derived(last && profil()?.outbox.some((o) => o.path === last.path));
</script>

<main class="main">
  <h1>Séance terminée</h1>
  {#if last}
    {#if waiting}
      <div class="card" style="background: var(--accent-tint); border-color: var(--accent)">
        {net.online
          ? 'Envoi en cours…'
          : "Hors ligne : ton débrief est gardé sur l'appareil. Il partira tout seul dès que le réseau revient."}
      </div>
    {:else}
      <div class="card" style="background: var(--ok-tint); border-color: var(--ok)">
        Débrief de {last.id} envoyé. Le prof le lit, fait le bilan et prépare la séance suivante.
      </div>
    {/if}
  {/if}
  {#if net.error}<div class="card small" style="color: var(--bad)">{net.error}</div>{/if}
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Retour à l'accueil</button>
</nav>
