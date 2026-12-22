<script>
  import { app, go, save } from '../lib/store.svelte.ts';
  import { NOTES } from '../lib/pitch.ts';
  import { tirer, juste, explication, nomCorde, nomComplet, casesDeLaNote, positions } from '../lib/manche.ts';
  import Manche from '../components/Manche.svelte';
  import { enregistrerQuiz } from '../lib/quiz-suivi.ts';
  import { net } from '../lib/sync.svelte.ts';

  const NB = 10;
  const NATURELLES = [0, 2, 4, 5, 7, 9, 11];
  const DIESES = [1, 3, 6, 8, 10];
  const DEFAUT = { mode: 'note', caseMax: 5, dieses: false, cordes: [1, 2, 3, 4, 5, 6] };

  let o = $state({ ...DEFAUT, ...(app.root.prefs.quiz || {}) });
  let etape = $state('reglage'); // reglage | jeu | fin
  let questions = $state([]);
  let i = $state(0);
  let reponse = $state(null); // { valeur, ok }
  let erreurs = $state([]);
  let score = $state(0);
  let suite = null;
  // Pour le suivi : réponses données, début, partie « Refaire mes erreurs ».
  let donnees = [];
  let debut = new Date();
  let reprise = false;
  let envoye = $state(false);

  const q = $derived(questions[i]);
  const possible = $derived(positions(o).length > 0);

  function memoriser() {
    app.root.prefs.quiz = $state.snapshot(o);
    save();
  }

  function demarrer(liste) {
    memoriser();
    questions = liste ?? tirer(o, NB);
    reprise = !!liste;
    donnees = [];
    debut = new Date();
    envoye = false;
    i = 0;
    score = 0;
    erreurs = [];
    reponse = null;
    etape = 'jeu';
  }

  function repondre(valeur) {
    if (reponse || !q) return;
    const ok = juste(q, o.mode, valeur, o.caseMax);
    reponse = { valeur, ok };
    donnees.push(valeur);
    if (ok) {
      score++;
      suite = setTimeout(suivant, 700);
    } else erreurs.push(q);
  }

  function suivant() {
    clearTimeout(suite);
    reponse = null;
    if (i + 1 >= questions.length) {
      etape = 'fin';
      envoyer();
    } else i++;
  }

  /** Envoie la partie dans le suivi (le prof s'en sert pour cibler les notes qui résistent). */
  function envoyer() {
    if (!donnees.length) return;
    envoye = !!enregistrerQuiz({
      options: $state.snapshot(o),
      questions: $state.snapshot(questions).slice(0, donnees.length),
      reponses: [...donnees],
      debut,
      fin: new Date(),
      reprise,
    });
    donnees = [];
  }

  function basculerCorde(n) {
    o.cordes = o.cordes.includes(n) ? o.cordes.filter((x) => x !== n) : [...o.cordes, n].sort();
  }

  // Marques sur le manche selon l'état de la question.
  const marques = $derived.by(() => {
    if (!q) return [];
    if (o.mode === 'note') {
      if (!reponse) return [{ corde: q.corde, case: q.case, ton: 'ask' }];
      return [{ corde: q.corde, case: q.case, ton: reponse.ok ? 'ok' : 'bad', texte: NOTES[q.note] }];
    }
    if (!reponse) return [];
    const bonnes = casesDeLaNote(q.corde, q.note, o.caseMax).map((c) => ({
      corde: q.corde,
      case: c,
      ton: 'ok',
      texte: NOTES[q.note],
    }));
    return reponse.ok ? bonnes : [{ corde: q.corde, case: reponse.valeur, ton: 'bad' }, ...bonnes];
  });
</script>

<main class="main">
  <h1>Quiz du manche</h1>

  {#if etape === 'reglage'}
    <div class="card stack">
      <div style="font-weight: 600">Exercice</div>
      <div class="row" style="gap: 8px">
        <button class="btn sm grow" class:outline={o.mode === 'note'} onclick={() => (o.mode = 'note')}>
          Quelle note ?
        </button>
        <button class="btn sm grow" class:outline={o.mode === 'case'} onclick={() => (o.mode = 'case')}>
          Où est la note ?
        </button>
      </div>
      <p class="quiet small" style="margin: 0">
        {o.mode === 'note'
          ? 'Un point apparaît sur le manche : choisis la note.'
          : 'Une note et une corde sont données : touche la bonne case.'}
      </p>
      <div style="font-weight: 600">Cases</div>
      <div class="row" style="gap: 8px">
        {#each [3, 5, 7, 12] as m (m)}
          <button class="btn sm grow" class:outline={o.caseMax === m} onclick={() => (o.caseMax = m)}>0 à {m}</button>
        {/each}
      </div>
      <div style="font-weight: 600">Notes</div>
      <div class="row" style="gap: 8px">
        <button class="btn sm grow" class:outline={!o.dieses} onclick={() => (o.dieses = false)}>Naturelles</button>
        <button class="btn sm grow" class:outline={o.dieses} onclick={() => (o.dieses = true)}>Avec dièses</button>
      </div>
      <div style="font-weight: 600">Cordes</div>
      <div class="row" style="gap: 6px">
        {#each [6, 5, 4, 3, 2, 1] as n (n)}
          <button
            class="btn sm grow corde-btn"
            class:outline={o.cordes.includes(n)}
            onclick={() => basculerCorde(n)}
            aria-label={nomCorde(n)}
            aria-pressed={o.cordes.includes(n)}
          >
            {n}
          </button>
        {/each}
      </div>
      <p class="quiet small" style="margin: 0">6 = Mi grave … 1 = Mi aigu. {NB} questions par partie.</p>
    </div>
    <Manche caseMax={o.caseMax} actives={o.cordes} />
  {:else if etape === 'jeu' && q}
    <div class="row between small quiet">
      <span>Question {i + 1} sur {questions.length}</span>
      <span>Score : <span style="color: var(--accent)">{score}</span></span>
    </div>
    <div class="consigne">
      {#if o.mode === 'note'}
        Quelle note ? <span class="quiet small">({nomCorde(q.corde)}, case {q.case})</span>
      {:else}
        Trouve <b style="color: var(--accent)">{NOTES[q.note]}</b> sur la {nomCorde(q.corde)}
      {/if}
    </div>
    <Manche
      caseMax={o.caseMax}
      actives={o.cordes}
      cible={o.mode === 'case' ? q.corde : null}
      {marques}
      onTap={o.mode === 'case' && !reponse ? (corde, c) => corde === q.corde && repondre(c) : null}
    />
    {#if o.mode === 'note'}
      <div class="notes">
        {#each NATURELLES as n (n)}
          <button
            class="btn sm"
            class:bon={reponse && n === q.note}
            class:faux={reponse && !reponse.ok && n === reponse.valeur}
            onclick={() => repondre(n)}
            disabled={!!reponse}
          >
            {NOTES[n]}
          </button>
        {/each}
      </div>
      {#if o.dieses}
        <div class="notes dieses">
          {#each DIESES as n (n)}
            <button
              class="btn sm"
              class:bon={reponse && n === q.note}
              class:faux={reponse && !reponse.ok && n === reponse.valeur}
              onclick={() => repondre(n)}
              disabled={!!reponse}
            >
              {nomComplet(n)}
            </button>
          {/each}
        </div>
      {/if}
    {/if}
    {#if reponse}
      <div class="card stack" style="gap: 6px; border-color: {reponse.ok ? 'var(--ok)' : 'var(--bad)'}">
        <div style="font-weight: 600; color: {reponse.ok ? 'var(--ok)' : 'var(--bad)'}">
          {reponse.ok ? 'Juste' : `Non : c'est ${nomComplet(q.note)}, case ${q.case}`}
        </div>
        {#if !reponse.ok}<div class="small">{explication(q)}</div>{/if}
      </div>
    {/if}
  {:else if etape === 'fin'}
    <div class="card stack" style="align-items: center; text-align: center">
      <div class="quiet small">Score</div>
      <div style="font-size: 48px; font-weight: 700; color: var(--accent)">{score} / {questions.length}</div>
      {#if envoye}
        <div class="quiet small">
          {net.online
            ? 'Résultat envoyé dans ton suivi, pour ton prof.'
            : 'Résultat enregistré : il partira dans ton suivi au retour du réseau.'}
        </div>
      {/if}
    </div>
    {#if erreurs.length}
      <div class="card stack">
        <div style="font-weight: 600">À revoir</div>
        {#each erreurs as e, k (k)}
          <div class="small">
            <b>{nomComplet(e.note)}</b> · {nomCorde(e.corde)}, case {e.case}<br />
            <span class="quiet">{explication(e)}</span>
          </div>
        {/each}
      </div>
    {:else}
      <p class="small" style="margin: 0; color: var(--ok)">Aucune erreur. Essaie plus de cases ou les dièses.</p>
    {/if}
  {/if}
</main>
<nav class="bar">
  {#if etape === 'reglage'}
    <button class="btn" onclick={() => go('home')}>Accueil</button>
    <button class="btn primary" onclick={() => demarrer()} disabled={!possible}>C'est parti</button>
  {:else if etape === 'jeu'}
    <button
      class="btn"
      onclick={() => {
        clearTimeout(suite);
        envoyer();
        etape = 'reglage';
      }}
    >
      Arrêter
    </button>
    <button class="btn primary" onclick={suivant} disabled={!reponse}>
      {i + 1 >= questions.length ? 'Résultat' : 'Suivant ›'}
    </button>
  {:else}
    <button class="btn" onclick={() => (etape = 'reglage')}>Réglages</button>
    {#if erreurs.length}
      <button class="btn primary" onclick={() => demarrer([...erreurs])}>Refaire mes erreurs</button>
    {:else}
      <button class="btn primary" onclick={() => demarrer()}>Nouvelle partie</button>
    {/if}
  {/if}
</nav>

<style>
  .consigne {
    font-size: 20px;
    min-height: 28px;
  }
  .notes {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8px;
  }
  .notes.dieses {
    grid-template-columns: repeat(3, 1fr);
  }
  .notes .btn {
    padding: 0 4px;
    font-size: 16px;
  }
  .notes.dieses .btn {
    font-size: 14px;
  }
  .btn.bon {
    border-color: var(--ok);
    color: var(--ok);
    opacity: 1;
  }
  .btn.faux {
    border-color: var(--bad);
    color: var(--bad);
    opacity: 1;
  }
  .corde-btn {
    padding: 0;
    min-width: 0;
  }
</style>
