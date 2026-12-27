<script>
  import { app, go, streak, inst, profil, instrument } from '../lib/store.svelte.ts';
  import { net, sync, configured } from '../lib/sync.svelte.ts';
  import { startSession, retourFor, goToExercise } from '../lib/session.ts';

  const p = $derived(profil());
  const ins = $derived(instrument());
  const d = $derived(inst());
  const s = $derived(d?.seance);
  const total = $derived(s ? s.exercices.reduce((a, e) => a + (Number(e.duree_min) || 0), 0) : 0);
  const days = $derived(
    d
      ? streak(
          Object.values(d.debriefs)
            .map((x) => x.d?.date)
            .filter(Boolean),
        )
      : 0,
  );
  const last = $derived(d?.sent.at(-1));
  const retour = $derived(last ? retourFor(last.id) : null);
  const remote = $derived(net.remoteCurrent && s && net.remoteCurrent.seanceId === s.id ? net.remoteCurrent : null);
  const plusieurs = $derived(app.root.profils.length > 1 || (p?.instruments.length ?? 0) > 1);
</script>

<main class="main">
  {#if !p || !configured(p)}
    <div class="card stack">
      <h1>Bienvenue</h1>
      <p style="margin: 0">
        VIAS Music Learn suit tes cours de musique sur tous tes appareils, même hors ligne. Ton suivi est rangé dans un
        dépôt privé sur GitHub (gratuit), qui sert aussi de cahier à ton prof ou à ton IA.
      </p>
      <p class="quiet small" style="margin: 0">
        Première fois ? L'assistant te guide en 4 étapes : compte GitHub, dépôt privé, clé d'accès, puis liaison. Compte
        une dizaine de minutes.
      </p>
      <button class="btn primary" onclick={() => go('assistant')}>Me guider pas à pas</button>
      <button class="btn sm" onclick={() => go('reglages')}>J'ai déjà mon dépôt et ma clé</button>
    </div>
  {:else if !p.profilTrouve && p.lastSync}
    <div class="card stack">
      <h1>Crée ton profil</h1>
      <p class="quiet" style="margin: 0">
        Le dépôt est relié mais il n'a pas encore de profil. Indique ton prénom et ton premier instrument.
      </p>
      <button class="btn primary" onclick={() => go('profil')}>Créer mon profil</button>
    </div>
  {:else if !ins}
    <div class="card stack">
      <h1>Aucun instrument</h1>
      <p class="quiet" style="margin: 0">
        {p.lastSync
          ? 'Ajoute un instrument pour commencer.'
          : 'Il faut une connexion pour récupérer ton suivi la première fois.'}
      </p>
      {#if p.lastSync}
        <button class="btn primary" onclick={() => go('instruments')}>Ajouter un instrument</button>
      {:else}
        <button class="btn primary" onclick={sync} disabled={!net.online || net.syncing}>Synchroniser</button>
      {/if}
    </div>
  {:else}
    <button class="who" onclick={() => go('instruments')} aria-label="Changer de profil ou d'instrument">
      <span class="quiet">{p.nom || p.config.repo}</span><span class="quiet">›</span><span class="instr">
        {ins.nom}
      </span>{#if plusieurs}<span class="quiet">▾</span>{/if}
    </button>
    {#if !s}
      <div class="card stack">
        <h1>Aucune séance</h1>
        <p class="quiet" style="margin: 0">
          Pas encore de séance pour {ins.nom}. Demande-la à ton prof, ou prépare-la avec ton IA.
        </p>
        <button class="btn primary" onclick={() => go('ia')}>Préparer avec mon IA</button>
      </div>
    {:else}
      <div class="quiet small">Prochaine séance{s.sous_titre ? ` · ${s.sous_titre}` : ''}</div>
      <h1 style="font-size: 40px; margin-top: -6px">{s.titre || `Séance ${s.id}`}</h1>
      <div class="row between small quiet" style="margin-top: -6px">
        <span>{total} min prévues</span>
        <span>Série : <span style="color: var(--accent)">{days} jour{days > 1 ? 's' : ''}</span></span>
      </div>
      {#if s.note}<div class="card small">{s.note}</div>{/if}
      <div class="quiet small" style="margin-bottom: -8px">Touche un exercice pour aller directement à lui.</div>
      <div class="card" style="padding: 4px 16px">
        {#each s.exercices as e, i (i)}
          <button
            class="row exo"
            onclick={() => (d?.current ? goToExercise(i) : startSession(undefined, i))}
            aria-label="Faire l'exercice {e.num} : {e.titre}"
          >
            <span class="num">{e.num}</span>
            <span style="flex: 1">{e.titre}</span>
            <span class="quiet small">{e.duree_min} min ›</span>
          </button>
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
  {/if}

  {#if remote && !d?.current}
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
  {#if ins && !d?.current}
    <button class="card small" style="text-align: left" onclick={() => go('bibliotheque')}>
      Bibliothèque de morceaux{p?.biblio?.b?.morceaux.length ? ` (${p.biblio.b.morceaux.length})` : ''} ›
    </button>
    <button class="card small" style="text-align: left" onclick={() => go('quizmanche')}>
      Quiz des notes sur le manche ›
    </button>
    <button class="card small" style="text-align: left" onclick={() => go('enregistrements')}>
      Mes enregistrements ›
    </button>
  {/if}
  {#if ins && s}
    <button class="card small" style="text-align: left" onclick={() => go('ia')}>
      Bilan et séance suivante avec ton IA (ChatGPT, Gemini, Claude…) ›
    </button>
  {/if}
  {#if p?.lastSync}<div class="quiet small">
      Dernière synchro : {new Date(p.lastSync).toLocaleString('fr-FR')}
    </div>{/if}
</main>

<nav class="bar home-bar">
  <button class="btn ico" onclick={() => go('journal')} disabled={!ins}>
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M4 4h12a4 4 0 0 1 4 4v12H8a4 4 0 0 1-4-4z" /><path d="M8 9h8M8 13h6" />
    </svg><span>Journal</span>
  </button>
  <button class="btn ico" onclick={() => go('progression')} disabled={!ins}>
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
    </svg><span>Progrès</span>
  </button>
  <button class="btn ico" onclick={() => go('reglages')}>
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
    </svg><span>Réglages</span>
  </button>
  {#if d?.current}
    <button
      class="btn primary"
      onclick={() => go(!d.current?.screen || d.current.screen === 'home' ? 'ressenti' : d.current.screen)}
    >
      Reprendre
    </button>
  {:else}
    <button class="btn primary" disabled={!s} onclick={() => startSession()}>Commencer</button>
  {/if}
</nav>

<style>
  .exo {
    width: 100%;
    padding: 12px 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: none;
    color: inherit;
    text-align: left;
    font: inherit;
  }
  .who {
    display: flex;
    align-items: center;
    gap: 6px;
    align-self: flex-start;
    background: none;
    border: 0;
    padding: 0;
    min-height: 36px;
    font-size: 14px;
    color: inherit;
  }
  .instr {
    background: var(--accent-tint);
    color: var(--accent);
    border-radius: 999px;
    padding: 4px 12px;
    font-weight: 600;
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
  .home-bar {
    gap: 6px;
    padding-inline: 12px;
  }
  .home-bar .ico {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    padding: 0 6px;
    width: 58px;
    flex: none;
    font-size: 11px;
  }
  .home-bar :global(.btn.primary) {
    min-width: 0;
    padding: 0 10px;
  }
</style>
