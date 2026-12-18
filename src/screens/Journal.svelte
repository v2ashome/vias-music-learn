<script>
  import { app, go } from '../lib/store.svelte.js';
  import { renderMarkdown } from '../lib/markdown.js';

  // Retours du prof, du plus récent au plus ancien
  const retours = $derived(Object.keys(app.data.retours).sort().reverse());
  let open = $state('');
</script>

<main class="main">
  <h1>Journal</h1>
  {#if retours.length}
    <div class="stack" style="gap: 8px">
      <div style="font-weight: 600">Bilans du prof</div>
      {#each retours as name (name)}
        <div class="card">
          <button
            class="row between"
            style="width: 100%; background: none; border: 0; padding: 0; min-height: 36px; text-align: left"
            aria-expanded={open === name}
            onclick={() => (open = open === name ? '' : name)}
          >
            <span>{name.replace(/\.md$/, '')}</span><span class="quiet">{open === name ? '−' : '+'}</span>
          </button>
          {#if open === name}
            <div class="md" style="margin-top: 10px">
              <!-- eslint-disable-next-line svelte/no-at-html-tags -- renderMarkdown échappe tout le texte (voir tests/markdown.test.js) -->
              {@html renderMarkdown(app.data.retours[name].text)}
            </div>
          {/if}
        </div>
      {/each}
    </div>
  {/if}
  {#if app.data.journalMd}
    <!-- eslint-disable-next-line svelte/no-at-html-tags -- renderMarkdown échappe tout le texte (voir tests/markdown.test.js) -->
    <div class="card md">{@html renderMarkdown(app.data.journalMd)}</div>
  {:else}
    <p class="quiet">Le journal sera là après la première synchro.</p>
  {/if}
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
