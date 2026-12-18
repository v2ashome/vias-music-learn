<script>
  import { onDestroy } from 'svelte';
  import { Metronome, MESURES, SUBDIVISIONS, beatsOf, makeTapper } from '../lib/metronome.js';

  /** preset : réglage du prof (peut être absent) ; m : état modifiable de cet exercice */
  let { preset = null, m, onchange } = $props();

  let current = $state(null);
  const metro = new Metronome((t) => (current = t));
  const tap = makeTapper();

  const beats = $derived(beatsOf(m.mesure));
  const motif = $derived(preset?.motif ? String(preset.motif).trim().split(/\s+/) : []);
  const differs = $derived(
    !!preset &&
      (m.bpm !== preset.bpm ||
        m.mesure !== (preset.mesure || '4/4') ||
        m.sub !== (preset.subdivision || 1) ||
        m.accent !== (preset.accent ?? true)),
  );
  const subLabel = (v) => SUBDIVISIONS.find((s) => s.value === v)?.label.toLowerCase() || 'noires';

  function params() {
    return { bpm: m.bpm, beats, sub: m.sub, accent: m.accent };
  }
  function changed() {
    if (m.on) {
      metro.set(params());
      m.lastBpm = m.bpm;
    }
    onchange?.();
  }
  function toggle() {
    m.on = !m.on;
    if (m.on) {
      m.used = true;
      m.lastBpm = m.bpm;
      metro.start(params());
    } else {
      metro.stop();
    }
    onchange?.();
  }
  function bump(d) {
    m.bpm = Math.max(20, Math.min(300, m.bpm + d));
    changed();
  }
  function onTap() {
    const b = tap();
    if (b) {
      m.bpm = Math.max(20, Math.min(300, b));
      changed();
    }
  }
  function reset() {
    m.bpm = preset.bpm;
    m.mesure = preset.mesure || '4/4';
    m.sub = preset.subdivision || 1;
    m.accent = preset.accent ?? true;
    changed();
  }

  // Reprise après rechargement : le son ne peut repartir sans un geste, on remet sur arrêt.
  if (m.on) m.on = false;
  onDestroy(() => metro.stop());
</script>

<div class="card stack" style="gap: 12px">
  <div class="row between">
    <div style="font-weight: 600">Métronome</div>
    <button class="btn sm" class:outline={m.on} aria-pressed={m.on} onclick={toggle}>
      {m.on ? 'Arrêter' : 'Activer'}
    </button>
  </div>

  {#if preset}
    <div class="quiet small">
      Préréglage du prof : {preset.bpm} à la noire · {preset.mesure || '4/4'} · {subLabel(
        preset.subdivision || 1,
      )}{#if preset.cible_bpm}
        · objectif {preset.cible_bpm}{/if}
      {#if preset.note}<br />{preset.note}{/if}
    </div>
  {/if}

  <div class="row" style="gap: 8px">
    <button class="btn sm" aria-label="Moins 5" onclick={() => bump(-5)}>−5</button>
    <button class="btn sm" aria-label="Moins 1" onclick={() => bump(-1)}>−1</button>
    <div class="bpm" aria-live="polite"><span>{m.bpm}</span><small>bpm</small></div>
    <button class="btn sm" aria-label="Plus 1" onclick={() => bump(1)}>+1</button>
    <button class="btn sm" aria-label="Plus 5" onclick={() => bump(5)}>+5</button>
  </div>

  <div class="beats" aria-hidden="true">
    {#each Array(beats) as _, k (k)}
      <span class="dot" class:on={current && current.beat === k} class:first={k === 0 && m.accent}></span>
    {/each}
  </div>

  {#if motif.length}
    <div class="motif" aria-label="Motif rythmique : {motif.join(' ')}">
      {#each motif as tok, k (k)}
        <span class:on={current && motif.length && current.n % motif.length === k}>
          {tok === '.' || tok === '·' ? '·' : tok}
        </span>
      {/each}
    </div>
  {/if}

  <div class="row" style="gap: 8px; flex-wrap: wrap">
    <button class="btn sm" onclick={onTap}>Tap tempo</button>
    <select aria-label="Mesure" style="width: auto" bind:value={m.mesure} onchange={changed}>
      {#each MESURES as x (x)}<option value={x}>{x}</option>{/each}
    </select>
    <select aria-label="Subdivision" style="width: auto" bind:value={m.sub} onchange={changed}>
      {#each SUBDIVISIONS as s (s.value)}<option value={s.value}>{s.label}</option>{/each}
    </select>
    <label class="check small">
      <input type="checkbox" bind:checked={m.accent} onchange={changed} />Accent sur le 1
    </label>
  </div>
  {#if differs}
    <button class="btn sm" onclick={reset}>Revenir au préréglage ({preset.bpm} bpm)</button>
  {/if}
</div>

<style>
  .bpm {
    flex: 1;
    text-align: center;
    font-family: 'Space Grotesk', sans-serif;
    font-weight: 700;
    font-size: 34px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .bpm small {
    display: block;
    font-size: 12px;
    font-weight: 400;
    color: var(--quiet);
    font-family: Inter, sans-serif;
  }
  .beats {
    display: flex;
    gap: 10px;
    justify-content: center;
  }
  .dot {
    width: 16px;
    height: 16px;
    border-radius: 50%;
    border: 2px solid var(--line);
  }
  .dot.first {
    border-color: var(--accent);
  }
  .dot.on {
    background: var(--ink);
    border-color: var(--ink);
  }
  .dot.first.on {
    background: var(--accent);
    border-color: var(--accent);
  }
  .motif {
    display: flex;
    gap: 4px;
    justify-content: center;
    flex-wrap: wrap;
    font-family: 'JetBrains Mono', monospace;
    font-size: 22px;
  }
  .motif span {
    min-width: 28px;
    padding-inline: 4px;
    text-align: center;
    border-radius: 8px;
    padding: 2px 0;
    color: var(--quiet);
  }
  .motif span.on {
    background: var(--accent);
    color: var(--accent-ink);
  }
</style>
