<script>
  import { go, inst, instrument } from '../lib/store.svelte.ts';
  import { progression, evolution } from '../lib/progress.ts';
  import Sparkline from '../components/Sparkline.svelte';

  const d = $derived(inst());
  const pr = $derived(
    progression(
      Object.values(d?.debriefs ?? {})
        .map((x) => x.d)
        .filter(Boolean),
    ),
  );
  const signe = (n) => (n > 0 ? `+${n}` : `${n}`);
  const fmtDate = (s) => new Date(`${s}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const heures = (m) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`);
</script>

<main class="main">
  <h1>Progression</h1>
  {#if instrument()}<div class="quiet small" style="margin-top: -8px">{instrument()?.nom}</div>{/if}

  {#if !pr.seances}
    <p class="quiet">Ta progression apparaîtra ici après ta première séance.</p>
  {:else}
    <div class="stats">
      <div class="card stat"><b>{pr.seances}</b><span>séance{pr.seances > 1 ? 's' : ''}</span></div>
      <div class="card stat"><b>{heures(pr.minutes)}</b><span>de pratique</span></div>
      <div class="card stat"><b>{pr.serie}</b><span>jour{pr.serie > 1 ? 's' : ''} de série</span></div>
      <div class="card stat">
        <b>{pr.notes.total ? `${Math.round((pr.notes.justes / pr.notes.total) * 100)} %` : '–'}</b>
        <span>notes justes{pr.notes.total ? ` (${pr.notes.justes}/${pr.notes.total})` : ''}</span>
      </div>
    </div>
    {#if pr.douleurs.length}
      <div class="card small" style="color: var(--bad); border-color: var(--bad)">
        Douleur signalée le {pr.douleurs.map(fmtDate).join(', ')}. Parles-en à ton prof si ce n'est pas déjà fait.
      </div>
    {/if}

    <div style="font-weight: 600; margin-top: 4px">Exercices</div>
    {#each pr.exercices as e (e.titre)}
      <div class="card stack" style="gap: 8px">
        <div class="row between" style="align-items: flex-start">
          <span style="font-weight: 600">{e.titre}</span>
          <span class="quiet small" style="white-space: nowrap">{e.fois}× · {Math.round(e.minutes)} min</span>
        </div>
        {#if e.mesures.length}
          <div class="row between small">
            <span style="flex: 1">
              {e.mesure}<br /><span class="quiet">
                {e.mesures.map((m) => m.valeur).join(' → ')}
                {#if evolution(e.mesures) !== null}
                  <b style="color: var(--accent)">({signe(evolution(e.mesures))})</b>{/if}
              </span>
            </span>
            <Sparkline points={e.mesures} label="Évolution : {e.mesures.map((m) => m.valeur).join(', ')}" />
          </div>
        {/if}
        {#if e.tempos.length}
          <div class="row between small">
            <span style="flex: 1">
              Tempo au métronome<br /><span class="quiet">
                {e.tempos.map((m) => m.valeur).join(' → ')} bpm
                {#if evolution(e.tempos) !== null}
                  <b style="color: var(--accent)">({signe(evolution(e.tempos))})</b>{/if}
              </span>
            </span>
            <Sparkline points={e.tempos} label="Tempos : {e.tempos.map((m) => m.valeur).join(', ')} bpm" />
          </div>
        {/if}
        {#if e.difficultesAjoutees}
          <div class="quiet small">Difficulté ajoutée par toi : {e.difficultesAjoutees} fois</div>
        {/if}
      </div>
    {/each}
    {#if pr.derniere}<p class="quiet small">Dernière séance : {fmtDate(pr.derniere)}</p>{/if}
  {/if}
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>

<style>
  .stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .stat {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .stat b {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 26px;
    color: var(--accent);
  }
  .stat span {
    font-size: 13px;
    color: var(--quiet);
  }
</style>
