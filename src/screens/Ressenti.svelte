<script>
  import { go, inst } from '../lib/store.svelte.ts';
  import { touch } from '../lib/session.ts';

  const c = $derived(inst()?.current);
  const levels = [1, 2, 3, 4, 5];
  function pick(key, n) {
    c.ressenti[key] = n;
    touch();
  }
</script>

{#if c}
  <main class="main">
    <h1>Comment tu te sens ?</h1>
    <p class="quiet small" style="margin: 0">Ça sert à lire ton débrief, pas à alléger la séance.</p>

    {#each [['fatigue', 'Fatigue', 'En forme', 'Épuisé'], ['tension', 'Tension', 'Détendu', 'Très tendu']] as [key, label, lo, hi] (key)}
      <div class="stack" style="gap: 8px">
        <div style="font-weight: 600">{label}</div>
        <div class="row" style="gap: 8px">
          {#each levels as n (n)}
            <button
              class="lvl"
              class:on={c.ressenti[key] === n}
              aria-pressed={c.ressenti[key] === n}
              aria-label="{label} {n} sur 5"
              onclick={() => pick(key, n)}
            >
              {n}
            </button>
          {/each}
        </div>
        <div class="row between small quiet"><span>{lo}</span><span>{hi}</span></div>
      </div>
    {/each}

    <label class="stack" style="gap: 8px; font-weight: 600">
      Note libre (facultatif)
      <textarea rows="3" bind:value={c.ressenti.note} oninput={touch} placeholder="Longue journée, épaule un peu raide…"
      ></textarea>
    </label>
  </main>
  <nav class="bar">
    <button class="btn" onclick={() => go('home')}>‹</button>
    <button class="btn primary" onclick={() => go('ex')}>
      {c.exIndex ? `Exercice ${c.exIndex + 1} ›` : 'Premier exercice'}
    </button>
  </nav>
{/if}

<style>
  .lvl {
    flex: 1;
    min-height: 56px;
    border-radius: 14px;
    border: 1px solid var(--line);
    background: var(--surface);
    font-size: 20px;
    font-weight: 600;
  }
  .lvl.on {
    background: var(--accent);
    border-color: var(--accent);
    color: var(--accent-ink);
  }
</style>
