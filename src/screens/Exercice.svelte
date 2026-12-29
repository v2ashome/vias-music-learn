<script>
  // Un exercice sur un écran : le manche avec les doigts, une phrase, le détail sur demande, un chrono qui part tout seul.
  import { onMount } from 'svelte';
  import { go, save, inst, profil } from '../lib/store.svelte.ts';
  import { touch, metroInit, goToExercise, demarrerChrono, arreterChrono, secondesChrono } from '../lib/session.ts';
  import { action, doute } from '../lib/presentation.ts';
  import Metronome from '../components/Metronome.svelte';
  import NoteDictee from '../components/NoteDictee.svelte';
  import Enregistreur from '../components/Enregistreur.svelte';
  import MancheAnime from '../components/MancheAnime.svelte';
  import { keepScreenOn } from '../lib/device.js';

  const s = $derived(inst()?.seance);
  const c = $derived(inst()?.current);
  const i = $derived(c ? c.exIndex : 0);
  const e = $derived(s?.exercices[i]);
  const t = $derived(c?.timer);
  let now = $state(Date.now());

  const running = $derived(!!t?.startedAt);
  const sec = $derived(t ? secondesChrono(t, now) : 0);
  const cible = $derived((Number(e?.duree_min) || 0) * 60);
  const fmt = (x) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;
  const details = $derived(
    e
      ? [
          ['Objectif', e.objectif],
          ['Cordes', e.cordes],
          ['Cases', e.frettes],
          ['Doigts', e.doigts],
        ].filter(([, v]) => v !== undefined && v !== null && v !== '')
      : [],
  );

  $effect.pre(() => {
    if (c && e && !c.exercices[i].metro) c.exercices[i].metro = metroInit(e);
  });

  // Le chrono part dès que l'exercice s'affiche (et à chaque changement d'exercice).
  $effect(() => {
    void i;
    if (c && e && !c.timer.startedAt && !c.timer.pause) demarrerChrono();
  });

  onMount(() => {
    keepScreenOn(true);
    const iv = setInterval(() => (now = Date.now()), 500);
    return () => {
      clearInterval(iv);
      arreterChrono();
      keepScreenOn(false);
    };
  });

  function pause() {
    if (running) {
      arreterChrono();
      t.pause = true;
    } else {
      t.pause = false;
      demarrerChrono();
    }
    touch();
  }
  function moveTo(k) {
    arreterChrono();
    if (k < 0) return go('ressenti');
    if (k >= s.exercices.length) return go('debrief');
    goToExercise(k);
    save();
  }
</script>

{#if c && e}
  <main class="main ecran">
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
    <h1 class="titre">{e.titre || 'Exercice'}</h1>

    {#key i}
      {#if e.manche?.etapes?.length}
        <MancheAnime manche={e.manche} />
      {:else if e.tab}
        <pre class="tab">{e.tab}</pre>
      {/if}
    {/key}

    <p class="action">{action(e)}</p>

    {#key i}
      <details class="doute">
        <summary>Un doute ?</summary>
        <div class="stack" style="gap: 10px; margin-top: 4px">
          {#each doute(e) as p, k (k)}<p class="small">{p}</p>{/each}
          {#if e.manche?.etapes?.length && e.tab}<pre class="tab">{e.tab}</pre>{/if}
          <div class="card" style="padding: 4px 14px">
            {#each details as [k, v], n (k)}
              <div class="field" class:last={n === details.length - 1}>
                <div class="quiet small" style="width: 70px; flex: none">{k}</div>
                <div class="small" style={k === 'Objectif' ? 'color: var(--accent)' : ''}>{v}</div>
              </div>
            {/each}
          </div>
        </div>
      </details>

      <details class="doute outils">
        <summary>
          Noter, s'enregistrer{#if c.exercices[i].texte}<span class="dot" aria-label="(note remplie)">●</span>{/if}
        </summary>
        <div class="stack" style="gap: 12px; margin-top: 4px">
          <NoteDictee
            bind:value={c.exercices[i].texte}
            onchange={touch}
            label="Note sur l'exercice {e.num}"
            placeholder="Ressenti, difficulté, ce que tu as remarqué…"
          />
          <div class="quiet small">Facultatif. Tu la retrouveras dans ton débrief à la fin.</div>
          <Enregistreur
            contexte={{
              profil: profil()?.id ?? '',
              instrument: profil()?.instrument ?? null,
              seance: c.seanceId,
              num: e.num,
              titre: `${c.seanceId} · ${e.num}. ${e.titre}`,
            }}
          />
          <div class="quiet small">Les prises restent sur cet appareil : elles ne sont pas envoyées au suivi.</div>
        </div>
      </details>
      {#if e.metronome && c.exercices[i].metro}
        <Metronome preset={e.metronome} m={c.exercices[i].metro} onchange={touch} />
      {/if}
    {/key}
  </main>
  <nav class="bar pied">
    <button class="btn" aria-label="Exercice précédent" onclick={() => moveTo(i - 1)}>‹</button>
    <button class="minuteur" aria-label={running ? 'Mettre le chrono en pause' : 'Reprendre le chrono'} onclick={pause}>
      <span class="clock" style="color: {running ? 'var(--ink)' : 'var(--quiet)'}">{fmt(sec)}</span>
      <span class="small" style="color: {sec >= cible && cible ? 'var(--ok)' : 'var(--quiet)'}">
        {running ? (cible ? `environ ${e.duree_min} min` : '') : 'en pause'}
      </span>
    </button>
    <button class="btn primary suivant" onclick={() => moveTo(i + 1)}>
      {i === s.exercices.length - 1 ? 'Débrief' : 'Exercice suivant'}
    </button>
  </nav>
{/if}

<style>
  .ecran {
    gap: 14px;
  }
  .titre {
    margin: 0;
    font-size: 30px;
    line-height: 1.05;
  }
  .action {
    margin: 0;
    font-size: 20px;
    line-height: 1.35;
  }
  .doute summary {
    min-height: 44px;
    display: flex;
    align-items: center;
    cursor: pointer;
    color: var(--accent);
    font-weight: 600;
  }
  .doute p {
    margin: 0;
  }
  .outils summary {
    color: var(--quiet);
  }
  .dot {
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
  .field {
    display: flex;
    gap: 12px;
    padding: 9px 0;
    border-bottom: 1px solid var(--line);
  }
  .field.last {
    border-bottom: 0;
  }
  .pied {
    align-items: center;
  }
  .minuteur {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    background: none;
    border: 0;
    padding: 0 4px;
    color: inherit;
    cursor: pointer;
    font: inherit;
  }
  .clock {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 28px;
    font-weight: 700;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .suivant {
    flex: 1;
  }
</style>
