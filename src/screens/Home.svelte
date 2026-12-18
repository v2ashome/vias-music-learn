<script>
  import { app, go, streak } from '../lib/store.svelte.js';
  import { net, sync, configured } from '../lib/sync.svelte.js';
  import { startSession, retourFor } from '../lib/session.js';

  const s = $derived(app.data.seance);
  const total = $derived(s ? s.exercices.reduce((a, e) => a + (Number(e.duree_min) || 0), 0) : 0);
  const days = $derived(streak(app.data.debriefDates));
  const last = $derived(app.data.sent.at(-1));
  const retour = $derived(last ? retourFor(last.id) : null);
  const remote = $derived(net.remoteCurrent && s && net.remoteCurrent.seanceId === s.id ? net.remoteCurrent : null);
</script>

<main class="main">
  {#if !configured()}
    <div class="card stack">
      <h1>Bienvenue</h1>
      <p class="quiet" style="margin: 0">
        Pour commencer, relie l'appli à ton dépôt de suivi avec ta clé d'accès GitHub. C'est à faire une seule fois sur
        cet appareil.
      </p>
      <button class="btn primary" onclick={() => go('reglages')}>Relier le dépôt</button>
    </div>
  {:else if !s}
    <div class="card stack">
      <h1>Aucune séance</h1>
      <p class="quiet" style="margin: 0">
        La prochaine séance n'est pas encore sur cet appareil. Il faut une connexion pour la récupérer la première fois.
      </p>
      <button class="btn primary" onclick={sync} disabled={!net.online || net.syncing}>Synchroniser</button>
    </div>
  {:else}
    <div class="quiet small">Prochaine séance{s.sous_titre ? ` · ${s.sous_titre}` : ''}</div>
    {#if s.instrument}<div class="instr">{s.instrument}</div>{/if}
    <h1 style="font-size: 40px">{s.titre || `Séance ${s.id}`}</h1>
    <div class="row between small quiet" style="margin-top: -6px">
      <span>{total} min prévues</span>
      <span>Série : <span style="color: var(--accent)">{days} jour{days > 1 ? 's' : ''}</span></span>
    </div>
    {#if s.note}<div class="card small">{s.note}</div>{/if}
    <div class="card" style="padding: 4px 16px">
      {#each s.exercices as e, i (i)}
        <div class="row" style="padding: 12px 0; border-bottom: 1px solid var(--line)">
          <span class="num">{e.num}</span>
          <span style="flex: 1">{e.titre}</span>
          <span class="quiet small">{e.duree_min} min</span>
        </div>
      {/each}
      {#if s.questions?.length}
        <div class="row" style="padding: 12px 0">
          <span class="num">?</span><span style="flex: 1">
            {s.questions.length} question{s.questions.length > 1 ? 's' : ''} de notes
          </span>
        </div>
      {/if}
    </div>
  {/if}

  {#if remote && !app.data.current}
    <button class="card" style="text-align: left; border-color: var(--accent)" onclick={() => startSession(remote)}>
      Séance {remote.seanceId} commencée sur un autre appareil : la reprendre ici ›
    </button>
  {/if}
  {#if retour}
    <button
      class="card"
      style="text-align: left; background: var(--ok-tint); min-height: 56px"
      onclick={() => go('retour')}
    >
      Retour du prof disponible pour {last.id} ›
    </button>
  {/if}
  {#if net.error}<div class="card small" style="color: var(--bad)">{net.error}</div>{/if}
  {#if app.data.lastSync}<div class="quiet small">
      Dernière synchro : {new Date(app.data.lastSync).toLocaleString('fr-FR')}
    </div>{/if}
</main>

<nav class="bar">
  <button class="btn" onclick={() => go('journal')}>Journal</button>
  <button class="btn" onclick={() => go('reglages')} aria-label="Réglages">
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="3" /><path
        d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"
      />
    </svg>
  </button>
  {#if app.data.current}
    <button
      class="btn primary"
      onclick={() => go(app.data.current.screen === 'home' ? 'ressenti' : app.data.current.screen)}
    >
      Reprendre la séance
    </button>
  {:else}
    <button class="btn primary" disabled={!s} onclick={() => startSession()}>Commencer</button>
  {/if}
</nav>

<style>
  .instr {
    align-self: flex-start;
    background: var(--accent-tint);
    color: var(--accent);
    border-radius: 999px;
    padding: 4px 12px;
    font-size: 14px;
    font-weight: 600;
    margin-bottom: -6px;
  }
  .num {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--accent-tint);
    color: var(--accent);
    display: flex;
    align-items: center;
    justify-content: center;
    font-weight: 600;
    font-size: 14px;
    flex: none;
  }
</style>
