<script>
  import { onMount } from 'svelte';
  import { app, loadState, go } from './lib/store.svelte.js';
  import { net, startAutoSync, sync, configured } from './lib/sync.svelte.js';
  import Home from './screens/Home.svelte';
  import Ressenti from './screens/Ressenti.svelte';
  import Exercice from './screens/Exercice.svelte';
  import Debrief from './screens/Debrief.svelte';
  import Quiz from './screens/Quiz.svelte';
  import Fin from './screens/Fin.svelte';
  import Retour from './screens/Retour.svelte';
  import Journal from './screens/Journal.svelte';
  import Reglages from './screens/Reglages.svelte';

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
  };
  const Screen = $derived(screens[app.screen] || Home);

  onMount(async () => {
    await loadState();
    startAutoSync();
  });

  $effect(() => {
    document.documentElement.dataset.theme = app.data.prefs.theme;
    document.documentElement.dataset.tab = app.data.prefs.tabSize;
  });

  const status = $derived.by(() => {
    const waiting = app.data.outbox.length;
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
        <span>VIAS<span class="dot"> ·</span> music learn</span>
      </button>
      <button class="pill" onclick={() => (configured() ? sync() : go('reglages'))} title="Synchroniser maintenant">
        <span class="led" style="background: {status.color}"></span>{status.label}
      </button>
    </header>
    <Screen />
  </div>
{/if}
