<script>
  import { app, go } from '../lib/store.svelte.js';
  import { touch, finishSession } from '../lib/session.js';

  const s = $derived(app.data.seance);
  const c = $derived(app.data.current);
  let sending = $state(false);
  async function finish() {
    sending = true;
    await finishSession();
  }
</script>

{#if c && s}
  <main class="main">
    <h1>{s.questions?.length || 0} questions de notes</h1>
    <p class="quiet small" style="margin: 0">Réponds avant de regarder la correction.</p>
    {#each s.questions || [] as q, k (k)}
      <div class="card stack" style="gap: 10px">
        <div style="font-size: 16px">{q.question}</div>
        <div class="row">
          <input
            type="text"
            aria-label="Ta réponse"
            placeholder="Ta réponse"
            bind:value={c.questions[k].reponse}
            oninput={touch}
            disabled={c.questions[k].vue}
          />
          <button
            class="btn sm outline"
            onclick={() => {
              c.questions[k].vue = true;
              touch();
            }}
            disabled={c.questions[k].vue}
          >
            Voir
          </button>
        </div>
        {#if c.questions[k].vue}<div style="color: var(--ok)">Réponse : {q.reponse}</div>{/if}
      </div>
    {/each}
  </main>
  <nav class="bar">
    <button class="btn" onclick={() => go('debrief')}>‹</button>
    <button class="btn primary" onclick={finish} disabled={sending}>Terminer et envoyer au prof</button>
  </nav>
{/if}
