<script>
  import { onMount } from 'svelte';
  import { go, save, inst, profil } from '../lib/store.svelte.ts';
  import { touch, REQUIRED, metroInit, goToExercise, countPassage } from '../lib/session.ts';
  import Metronome from '../components/Metronome.svelte';
  import NoteDictee from '../components/NoteDictee.svelte';
  import Enregistreur from '../components/Enregistreur.svelte';
  import { keepScreenOn, endSignal } from '../lib/device.js';

  const s = $derived(inst()?.seance);
  const c = $derived(inst()?.current);
  const i = $derived(c ? c.exIndex : 0);
  const e = $derived(s?.exercices[i]);
  const t = $derived(c?.timer);
  let now = $state(Date.now());

  const running = $derived(!!t?.endAt);
  const left = $derived(t ? (t.endAt ? Math.max(0, Math.ceil((t.endAt - now) / 1000)) : t.left) : 0);
  const done = $derived(!running && left === 0);
  const fmt = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  const labels = { cordes: 'Cordes', frettes: 'Frettes', doigts: 'Doigts', duree_min: 'Durée', objectif: 'Objectif' };

  $effect.pre(() => {
    if (c && e && !c.exercices[i].metro) c.exercices[i].metro = metroInit(e);
  });

  onMount(() => {
    keepScreenOn(true);
    const iv = setInterval(() => {
      now = Date.now();
      if (t?.endAt && now >= t.endAt) {
        stop(0);
        endSignal();
      }
    }, 250);
    return () => {
      clearInterval(iv);
      keepScreenOn(false);
    };
  });

  function stop(rest) {
    c.exercices[i].joueS += Math.round((Date.now() - t.startedAt) / 1000);
    t.left = rest;
    t.endAt = null;
    t.startedAt = null;
    touch();
  }
  function toggle() {
    if (running) return stop(left);
    if (done) {
      t.left = (Number(e.duree_min) || 0) * 60;
      t.compte = false;
    }
    countPassage();
    t.startedAt = Date.now();
    t.endAt = Date.now() + t.left * 1000;
    touch();
  }
  function plusMinute() {
    if (running) t.endAt += 60000;
    else t.left += 60;
    touch();
  }
  function moveTo(k) {
    if (running) stop(left);
    if (k < 0) return go('ressenti');
    if (k >= s.exercices.length) return go('debrief');
    goToExercise(k);
    save();
  }
</script>

{#if c && e}
  <main class="main">
    <div class="progress"><div style="width: {((i + 1) / s.exercices.length) * 100}%"></div></div>
    <div class="row between" style="gap: 10px">
      <label class="quiet small jump">
        <span class="sr">Aller à l'exercice</span>
        <select value={i} onchange={(ev) => moveTo(Number(ev.currentTarget.value))}>
          {#each s.exercices as x, k (k)}
            <option value={k}>Exercice {k + 1} sur {s.exercices.length} · {x.titre}</option>
          {/each}
        </select>
      </label>
      {#if c.exercices[i].passages > 1}<span class="small" style="color: var(--accent)">
          {c.exercices[i].passages}e passage
        </span>{/if}
    </div>
    {#if s.instrument}<div class="quiet small" style="margin-top: -10px">{s.instrument}</div>{/if}
    <h1>{e.titre || 'Titre manquant'}</h1>
    <div class="split">
      <div class="stack">
        <div class="card" style="padding: 4px 16px">
          {#each REQUIRED as k, n (k)}
            <div class="field" class:last={n === REQUIRED.length - 1}>
              <div class="quiet small" style="width: 76px; flex: none">{labels[k]}</div>
              {#if e[k] === undefined || e[k] === null || e[k] === ''}
                <div class="missing">Manquant : à signaler au prof</div>
              {:else}
                <div style="font-size: 15px; {k === 'objectif' ? 'color: var(--accent)' : ''}">
                  {k === 'duree_min' ? `${e[k]} min` : e[k]}
                </div>
              {/if}
            </div>
          {/each}
        </div>
        {#if e.consigne}<div class="card small">{e.consigne}</div>{/if}
      </div>
      <div class="stack">
        {#if e.tab}<pre class="tab">{e.tab}</pre>{/if}
        <div class="card row" style="gap: 14px">
          <div class="clock" style="color: {done ? 'var(--ok)' : running ? 'var(--accent)' : 'var(--ink)'}">
            {fmt(left)}
          </div>
          <button class="btn sm" onclick={plusMinute}>+1 min</button>
        </div>
        {#if done}<div style="color: var(--accent)" class="small">
            Temps écoulé. Passe à la suite quand tu veux.
          </div>{/if}
        {#key i}
          <details class="card note" open={!!c.exercices[i].texte}>
            <summary>
              Note sur cet exercice{#if c.exercices[i].texte}<span class="dot" aria-label="(remplie)">●</span>{/if}
            </summary>
            <div class="stack" style="gap: 8px; margin-top: 10px">
              <NoteDictee
                bind:value={c.exercices[i].texte}
                onchange={touch}
                label="Note sur l'exercice {e.num}"
                placeholder="Ressenti, difficulté, ce que tu as remarqué…"
              />
              <div class="quiet small">Facultatif. Tu la retrouveras dans ton débrief à la fin.</div>
            </div>
          </details>
          <details class="card note">
            <summary>S'enregistrer et se réécouter</summary>
            <div style="margin-top: 10px">
              <Enregistreur
                contexte={{
                  profil: profil()?.id ?? '',
                  instrument: profil()?.instrument ?? null,
                  seance: c.seanceId,
                  num: e.num,
                  titre: `${c.seanceId} · ${e.num}. ${e.titre}`,
                }}
              />
              <div class="quiet small" style="margin-top: 6px">
                Les prises restent sur cet appareil : elles ne sont pas envoyées au suivi.
              </div>
            </div>
          </details>
        {/key}
        {#key i}{#if c.exercices[i].metro}
            <Metronome preset={e.metronome || null} m={c.exercices[i].metro} onchange={touch} />
          {/if}{/key}
      </div>
    </div>
  </main>
  <nav class="bar">
    <button class="btn" aria-label="Exercice précédent" onclick={() => moveTo(i - 1)}>‹</button>
    <button
      class="btn primary"
      style={running ? 'background: var(--surface); color: var(--accent); border: 1px solid var(--accent)' : ''}
      onclick={toggle}
    >
      {done ? 'Relancer' : running ? 'Pause' : 'Démarrer'}
    </button>
    <button class="btn" onclick={() => moveTo(i + 1)}>
      {i === s.exercices.length - 1 ? 'Débrief ›' : 'Suivant ›'}
    </button>
  </nav>
{/if}

<style>
  .note summary {
    cursor: pointer;
    min-height: 36px;
    display: flex;
    align-items: center;
    font-weight: 600;
  }
  .note .dot {
    color: var(--accent);
    margin-left: 6px;
    font-size: 12px;
  }
  .jump {
    flex: 1;
    min-width: 0;
  }
  .jump select {
    width: 100%;
    text-overflow: ellipsis;
    min-height: 36px;
    padding: 4px 8px;
    font-size: 13px;
    background: transparent;
    color: var(--quiet);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
  .progress {
    height: 6px;
    background: var(--line);
    border-radius: 3px;
    overflow: hidden;
  }
  .progress div {
    height: 6px;
    background: var(--accent);
  }
  .field {
    display: flex;
    gap: 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .field.last {
    border-bottom: 0;
  }
  .clock {
    flex: 1;
    font-family: 'Space Grotesk', sans-serif;
    font-size: 48px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }
</style>
