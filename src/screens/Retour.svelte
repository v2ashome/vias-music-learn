<script>
  import { go, inst } from '../lib/store.svelte.ts';
  import { retourFor } from '../lib/session.ts';
  import { renderMarkdown } from '../lib/markdown.js';

  const last = $derived(inst()?.sent.at(-1));
  const r = $derived(last ? retourFor(last.id) : null);
</script>

<main class="main">
  {#if r}
    <div class="quiet small">Retour du prof · {last.id}</div>
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- renderMarkdown échappe tout le texte (voir tests/markdown.test.js) -->
    <div class="card md">{@html renderMarkdown(r.text)}</div>
  {:else}
    <h1>Pas encore de retour</h1>
    <p class="quiet">Le bilan apparaîtra ici dès que le prof l'aura écrit.</p>
  {/if}
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
