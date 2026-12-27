<script>
  import { app, go, save, profil, today } from '../lib/store.svelte.ts';
  import { sync } from '../lib/sync.svelte.ts';
  import { bibliothequePaths } from '../lib/paths.ts';
  import {
    parStatut,
    propositionsEnAttente,
    proposition,
    nomProposition,
    autresVersions,
    STATUTS,
  } from '../lib/bibliotheque.ts';
  import Metronome from '../components/Metronome.svelte';
  import NoteDictee from '../components/NoteDictee.svelte';

  const p = $derived(profil());
  const b = $derived(p?.biblio?.b ?? null);
  const groupes = $derived(parStatut(b));
  const attente = $derived(
    propositionsEnAttente(Object.fromEntries(Object.entries(p?.propositions ?? {}).map(([n, v]) => [n, v.p])), b),
  );
  const nomInstrument = (id) => p?.instruments.find((i) => i.id === id)?.nom ?? id;

  let vue = $state('liste'); // liste | fiche | proposer
  let choisi = $state(null);
  let metro = $state(null);
  let form = $state({ titre: '', artiste: '', source: '', souhait: '', instrument: '' });
  let envoye = $state('');

  function ouvrir(m) {
    choisi = m;
    metro = {
      on: false,
      used: false,
      bpm: m.tempo_bpm || 80,
      mesure: m.mesure || '4/4',
      sub: 1,
      accent: true,
      lastBpm: null,
    };
    vue = 'fiche';
    window.scrollTo(0, 0);
  }

  function nouveau() {
    form = { titre: '', artiste: '', source: '', souhait: '', instrument: p?.instrument ?? '' };
    envoye = '';
    vue = 'proposer';
  }

  function proposer() {
    if (!p) return;
    const date = today();
    const x = proposition(form, date, form.instrument || null, app.root.device);
    const nom = nomProposition(date, x.titre, app.root.device);
    p.outbox.push({
      path: `${bibliothequePaths(p.config.dossier).propositions}/${nom}`,
      text: JSON.stringify(x, null, 2) + '\n',
      message: `Proposition de morceau : ${x.titre} (VIAS Music Learn)`,
      mode: 'creer',
    });
    p.propositions = { ...(p.propositions ?? {}), [nom]: { sha: '', p: x } };
    save();
    sync();
    envoye = x.titre;
    vue = 'liste';
  }

  const meta = (m) =>
    [
      m.tonalite && `Tonalité : ${m.tonalite}`,
      m.accordage && `Accordage : ${m.accordage}`,
      m.tempo_bpm && `${m.tempo_bpm} bpm`,
      m.mesure,
    ]
      .filter(Boolean)
      .join(' · ');
</script>

<main class="main">
  {#if vue === 'liste'}
    <h1>Bibliothèque</h1>
    {#if envoye}
      <div class="card small" style="background: var(--ok-tint)">
        « {envoye} » est proposé. Ton prof le verra à ton prochain bilan (« Avec ton IA ») : il vérifie la tablature et te
        prépare un petit passage.
      </div>
    {/if}
    {#if p?.biblio?.erreurs?.length}
      <div class="card small" style="color: var(--bad)">
        bibliotheque.json est mal formé : préviens ton prof. {p.biblio.erreurs[0]}
      </div>
    {/if}
    {#each groupes as g (g.statut)}
      <div class="quiet small" style="margin-bottom: -8px">{g.titre}</div>
      <div class="card" style="padding: 4px 16px">
        {#each g.morceaux as m (m.id)}
          <button class="row ligne" onclick={() => ouvrir(m)}>
            <span style="flex: 1; min-width: 0">
              <span class="titre">{m.titre}</span>
              <span class="quiet small">
                {m.artiste}{m.instrument ? ` · ${nomInstrument(m.instrument)}` : ''}{m.son ? ' · son' : ''}
              </span>
            </span>
            <span class="quiet">›</span>
          </button>
        {/each}
      </div>
    {:else}
      {#if !attente.length}
        <p class="quiet" style="margin: 0">
          Ta bibliothèque est vide. Propose un morceau que tu aimerais jouer : ton prof vérifie la tablature, en tire un
          petit passage à ton niveau et te donne les réglages du son.
        </p>
      {/if}
    {/each}
    {#if attente.length}
      <div class="quiet small" style="margin-bottom: -8px">Proposés, en attente du prof</div>
      <div class="card" style="padding: 8px 16px">
        {#each attente as a (a.nom)}
          <div class="small" style="padding: 6px 0">
            <b>{a.p.titre}</b> <span class="quiet">· {a.p.artiste}</span>
            {#if p?.propositions?.[a.nom]?.sha === ''}<span class="quiet"> · pas encore envoyé</span>{/if}
          </div>
        {/each}
      </div>
    {/if}
  {:else if vue === 'fiche' && choisi}
    {@const m = choisi}
    <div class="quiet small">{STATUTS[m.statut]}{m.instrument ? ` · ${nomInstrument(m.instrument)}` : ''}</div>
    <h1 style="margin-top: -6px">{m.titre}</h1>
    <div class="quiet" style="margin-top: -8px">{m.artiste}{m.interprete ? ` · joué par ${m.interprete}` : ''}</div>
    {#if meta(m)}<div class="small">{meta(m)}</div>{/if}
    {#if autresVersions(b, m).length}
      <div class="row" style="gap: 8px; flex-wrap: wrap">
        <span class="quiet small">Autre version :</span>
        {#each autresVersions(b, m) as v (v.id)}
          <button class="btn sm" onclick={() => ouvrir(v)}>
            {v.instrument ? nomInstrument(v.instrument) : v.titre} ›
          </button>
        {/each}
      </div>
    {/if}
    {#if m.note}<div class="card small">{m.note}</div>{/if}

    {#each m.passages ?? [] as x, k (k)}
      <div class="card stack" style="gap: 8px">
        <div class="row between">
          <span style="font-weight: 600">{x.titre}</span>
          {#if x.tempo_bpm}
            <button class="btn sm" onclick={() => (metro.bpm = x.tempo_bpm)} disabled={metro.on}>
              Métronome à {x.tempo_bpm}
            </button>
          {/if}
        </div>
        {#if x.consigne}<div class="small">{x.consigne}</div>{/if}
        {#if x.tab}<pre class="tab">{x.tab}</pre>{/if}
      </div>
    {/each}

    {#if m.son}
      <div class="card stack" style="gap: 8px">
        <div style="font-weight: 600">
          Son : {m.son.appareil}{m.son.memoire ? ` · mémoire ${m.son.memoire}` : ''}
        </div>
        {#if m.son.guitare}<div class="small">Guitare : {m.son.guitare}</div>{/if}
        {#if m.son.type_ampli}<div class="small">Type d'ampli : <b>{m.son.type_ampli}</b></div>{/if}
        {#if m.son.reglages}
          <div class="grille">
            {#each Object.entries(m.son.reglages) as [k, v] (k)}
              <div class="reglage"><span class="quiet small">{k}</span><b>{v}</b></div>
            {/each}
          </div>
        {/if}
        {#each m.son.effets ?? [] as e, j (j)}
          <div class="small">
            <b>{e.nom}</b>{#if e.reglages}
              : {Object.entries(e.reglages)
                .map(([k, v]) => `${k} ${v}`)
                .join(' · ')}{/if}
          </div>
        {/each}
        {#if m.son.note}<div class="quiet small">{m.son.note}</div>{/if}
      </div>
    {/if}

    {#if metro}
      {#key m.id}<Metronome
          preset={m.tempo_bpm ? { bpm: m.tempo_bpm, mesure: m.mesure } : null}
          m={metro}
          onchange={() => {}}
        />{/key}
    {/if}
    {#if m.source}<div class="quiet small">Source : {m.source}</div>{/if}
  {:else if vue === 'proposer'}
    <h1>Proposer un morceau</h1>
    <div class="card stack">
      <label class="stack" style="gap: 6px">Titre<input type="text" bind:value={form.titre} /></label>
      <label class="stack" style="gap: 6px">Artiste<input type="text" bind:value={form.artiste} /></label>
      {#if (p?.instruments.length ?? 0) > 1}
        <label class="stack" style="gap: 6px">
          Instrument
          <select bind:value={form.instrument}>
            {#each p?.instruments ?? [] as i (i.id)}<option value={i.id}>{i.nom}</option>{/each}
          </select>
        </label>
      {/if}
      <label class="stack" style="gap: 6px">
        Lien ou tablature (facultatif)
        <textarea
          rows="4"
          bind:value={form.source}
          placeholder="Colle un lien vers la tablature, ou la tablature elle-même"></textarea>
      </label>
      <div class="stack" style="gap: 6px">
        Ce que tu veux travailler (facultatif)
        <NoteDictee
          bind:value={form.souhait}
          label="Ce que tu veux travailler"
          placeholder="Le riff d'intro, le refrain…"
        />
      </div>
      <p class="quiet small" style="margin: 0">
        Ton prof vérifie la tablature et le tempo, choisit un petit passage à ton niveau pour la fin de séance, et
        ajoute les réglages du son.
      </p>
    </div>
  {/if}
</main>
<nav class="bar">
  {#if vue === 'liste'}
    <button class="btn" onclick={() => go('home')}>Accueil</button>
    <button class="btn primary" onclick={nouveau} disabled={!p}>Proposer un morceau</button>
  {:else if vue === 'fiche'}
    <button class="btn grow" onclick={() => (vue = 'liste')}>‹ Bibliothèque</button>
  {:else}
    <button class="btn" onclick={() => (vue = 'liste')}>Annuler</button>
    <button class="btn primary" onclick={proposer} disabled={!form.titre.trim() || !form.artiste.trim()}>
      Proposer
    </button>
  {/if}
</nav>

<style>
  .ligne {
    width: 100%;
    padding: 12px 0;
    border: 0;
    border-bottom: 1px solid var(--line);
    background: none;
    color: inherit;
    text-align: left;
    font: inherit;
  }
  .ligne:last-child {
    border-bottom: 0;
  }
  .titre {
    display: block;
  }
  .grille {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(84px, 1fr));
    gap: 8px;
  }
  .reglage {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 8px 4px;
    border: 1px solid var(--line);
    border-radius: 12px;
    font-size: 17px;
    text-align: center;
    overflow-wrap: anywhere;
  }
</style>
