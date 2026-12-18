<script>
  import { app, go } from '../lib/store.svelte.js';
  import { touch } from '../lib/session.js';
  import { dictationAvailable, startDictation } from '../lib/device.js';

  const s = $derived(app.data.seance);
  const c = $derived(app.data.current);
  let listening = $state(-1);
  let stopFn = null;
  let dictError = $state('');

  function dictate(k) {
    if (listening === k) {
      stopFn?.();
      return;
    }
    stopFn?.();
    dictError = '';
    listening = k;
    stopFn = startDictation({
      onText: (txt) => {
        const cur = c.exercices[k].texte;
        c.exercices[k].texte = cur ? `${cur.trimEnd()} ${txt}` : txt;
        touch();
      },
      onEnd: () => {
        if (listening === k) listening = -1;
      },
      onError: (err) => {
        dictError =
          err === 'network'
            ? 'La dictée du navigateur a besoin du réseau. Utilise le micro du clavier (Gboard), qui marche hors ligne.'
            : err === 'not-allowed'
              ? 'Micro refusé : autorise-le dans les réglages du navigateur.'
              : `Dictée interrompue (${err}).`;
        listening = -1;
      },
    });
  }
</script>

{#if c && s}
  <main class="main">
    <h1>Ton débrief</h1>
    <p class="quiet small" style="margin: 0">
      Un point par exercice. Tu peux dicter avec le bouton micro, ou avec le micro du clavier.
    </p>
    {#if dictError}<div class="card small" style="color: var(--bad)">{dictError}</div>{/if}
    {#each s.exercices as e, k (k)}
      <div class="card stack" style="gap: 10px">
        <div class="row between">
          <div style="font-weight: 600">{e.num}. {e.titre}</div>
          {#if dictationAvailable}
            <button
              class="btn sm"
              class:outline={listening === k}
              aria-label="Dicter le débrief de l'exercice {e.num}"
              aria-pressed={listening === k}
              onclick={() => dictate(k)}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
                aria-hidden="true"
              >
                <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
              </svg>
              {listening === k ? 'Stop' : ''}
            </button>
          {/if}
        </div>
        <textarea
          rows="3"
          aria-label="Débrief exercice {e.num}"
          bind:value={c.exercices[k].texte}
          oninput={touch}
          placeholder="Ce qui a marché, ce qui a coincé…"></textarea>
        {#if e.mesure}
          <label class="row between" style="color: var(--accent); font-size: 15px">
            {e.mesure}
            <input
              type="number"
              min="0"
              inputmode="numeric"
              style="width: 90px; text-align: center; border-color: var(--accent)"
              bind:value={c.exercices[k].mesure}
              oninput={touch}
            />
          </label>
        {/if}
        <label class="check quiet small">
          <input type="checkbox" bind:checked={c.exercices[k].difficulte} onchange={touch} />J'ai ajouté une difficulté
          (précise laquelle dans le texte)
        </label>
      </div>
    {/each}
    <label class="check card" style="background: var(--bad-tint); border-color: var(--bad)">
      <input type="checkbox" bind:checked={c.douleur} onchange={touch} style="accent-color: var(--bad)" />Douleur au
      poignet, à la main ou à l'avant-bras
    </label>
  </main>
  <nav class="bar">
    <button class="btn" onclick={() => go('ex')}>‹</button>
    <button class="btn primary" onclick={() => go('quiz')}>
      {s.questions?.length ? 'Questions de notes' : 'Terminer'}
    </button>
  </nav>
{/if}
