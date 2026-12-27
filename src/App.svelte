<script>
  import { onMount } from 'svelte';
  import { app, loadState, go, profil, inst } from './lib/store.svelte.ts';
  import { net, startAutoSync, sync, configured } from './lib/sync.svelte.ts';
  import { maj, initUpdate, redemarrer } from './lib/update.svelte.ts';
  import Home from './screens/Home.svelte';
  import Ressenti from './screens/Ressenti.svelte';
  import Exercice from './screens/Exercice.svelte';
  import Debrief from './screens/Debrief.svelte';
  import Quiz from './screens/Quiz.svelte';
  import Fin from './screens/Fin.svelte';
  import Retour from './screens/Retour.svelte';
  import Journal from './screens/Journal.svelte';
  import Reglages from './screens/Reglages.svelte';
  import Instruments from './screens/Instruments.svelte';
  import ProfilCreer from './screens/ProfilCreer.svelte';
  import Progression from './screens/Progression.svelte';
  import IA from './screens/IA.svelte';
  import Accordeur from './screens/Accordeur.svelte';
  import Assistant from './screens/Assistant.svelte';
  import QuizManche from './screens/QuizManche.svelte';
  import Enregistrements from './screens/Enregistrements.svelte';
  import Bibliotheque from './screens/Bibliotheque.svelte';
  import { ouvrirAccordeur } from './lib/accordeur-nav.ts';

  const screens = {
    home: Home,
    ressenti: Ressenti,
    ex: Exercice,
    debrief: Debrief,
    quiz: Quiz,
    fin: Fin,
    retour: Retour,
    journal: Journal,
    reglages: Reglages,
    instruments: Instruments,
    profil: ProfilCreer,
    progression: Progression,
    ia: IA,
    accordeur: Accordeur,
    assistant: Assistant,
    quizmanche: QuizManche,
    enregistrements: Enregistrements,
    bibliotheque: Bibliotheque,
  };
  const Screen = $derived(screens[app.screen] || Home);

  onMount(async () => {
    await loadState();
    initUpdate(() => !!inst()?.current);
    startAutoSync();
  });

  $effect(() => {
    document.documentElement.dataset.theme = app.root.prefs.theme;
    document.documentElement.dataset.tab = app.root.prefs.tabSize;
  });

  const status = $derived.by(() => {
    const waiting = profil()?.outbox.length ?? 0;
    if (!configured()) return { color: 'var(--quiet)', label: 'Non connecté' };
    if (!net.online)
      return { color: 'var(--quiet)', label: waiting ? `Hors ligne · ${waiting} en attente` : 'Hors ligne' };
    if (net.syncing) return { color: 'var(--accent)', label: 'Synchro…' };
    if (net.error) return { color: 'var(--bad)', label: 'Erreur de synchro' };
    if (waiting) return { color: 'var(--accent)', label: `${waiting} en attente` };
    return { color: 'var(--ok)', label: 'À jour' };
  });
</script>

{#if app.ready}
  <div class="shell">
    <header class="top">
      <button class="brand" onclick={() => go('home')} aria-label="Accueil">
        <img src="{import.meta.env.BASE_URL}logo.svg" alt="" aria-hidden="true" />
        <span>VIAS<span class="long"><span class="dot"> ·</span> music learn</span></span>
      </button>
      <button
        class="pill tuner-btn"
        class:on={app.screen === 'accordeur'}
        onclick={ouvrirAccordeur}
        aria-label="Accordeur"
        title="Accordeur"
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
          <path d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" />
        </svg>
      </button>
      <button class="pill" onclick={() => (configured() ? sync() : go('reglages'))} title="Synchroniser maintenant">
        <span class="led" style="background: {status.color}"></span>{status.label}
      </button>
    </header>
    {#if maj.prete && !inst()?.current}
      <div class="maj" role="status">
        <span>Nouvelle version prête</span>
        <button class="btn sm" onclick={redemarrer}>Redémarrer</button>
      </div>
    {/if}
    <Screen />
  </div>
{/if}

<style>
  .top :global(.brand) {
    white-space: nowrap;
    flex: none;
  }
  .top :global(.pill:not(.tuner-btn)) {
    min-width: 0;
    overflow: hidden;
    white-space: nowrap;
  }
  @media (max-width: 440px) {
    .top :global(.brand .long) {
      display: none;
    }
  }
  .tuner-btn {
    margin-left: auto;
    flex: none;
    padding: 0 10px;
  }
  .tuner-btn.on {
    color: var(--accent);
    border-color: var(--accent);
  }
  .maj {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    margin: 0 20px;
    padding: 8px 8px 8px 14px;
    border-radius: 12px;
    background: var(--accent-tint);
    color: var(--accent);
    font-size: 14px;
    font-weight: 600;
  }
</style>
