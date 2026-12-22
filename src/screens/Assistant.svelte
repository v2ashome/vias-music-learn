<script>
  import { go, profil, configDefaut } from '../lib/store.svelte.ts';
  import { relier } from '../lib/relier.ts';
  import { net } from '../lib/sync.svelte.ts';
  import { parseRepoInput, urlNouveauDepot, urlNouvelleCle, DEPOT_DEFAUT } from '../lib/onboarding.ts';

  // L'utilisateur quitte l'appli pour GitHub entre deux étapes : on retient où il en est (jamais la clé).
  const CLE = 'vml-assistant';
  const lu = (() => {
    try {
      return JSON.parse(localStorage.getItem(CLE) || '{}');
    } catch {
      return {};
    }
  })();
  let etape = $state(lu.etape || 1);
  let compte = $state(lu.compte || '');
  let depot = $state(lu.depot || '');
  let cle = $state('');
  let busy = $state(false);
  let msg = $state('');

  $effect(() => {
    localStorage.setItem(CLE, JSON.stringify({ etape, compte, depot }));
  });

  const TOTAL = 4;
  const lienDepot = $derived(depot || (compte.trim() ? `https://github.com/${compte.trim()}/${DEPOT_DEFAUT}` : ''));

  function aller(n) {
    etape = n;
    msg = '';
    window.scrollTo(0, 0);
  }

  async function terminer() {
    const d = parseRepoInput(lienDepot);
    if (!d || !d.owner || !d.repo) {
      msg = `Colle le lien de ton dépôt, par exemple https://github.com/v2ashome/${DEPOT_DEFAUT}`;
      return;
    }
    busy = true;
    msg = '';
    const r = await relier({ ...configDefaut(), owner: d.owner, repo: d.repo, token: cle }, true);
    busy = false;
    if (!r.relie) {
      msg = r.msg;
      return;
    }
    cle = '';
    localStorage.removeItem(CLE);
    go(profil()?.profilTrouve ? 'home' : 'profil');
  }
</script>

<main class="main">
  <h1>Mise en route</h1>
  <div class="row" style="gap: 6px" aria-label="Étape {etape} sur {TOTAL}">
    {#each Array.from({ length: TOTAL }, (_, i) => i + 1) as n (n)}
      <button class="dot" class:fait={n < etape} class:ici={n === etape} onclick={() => aller(n)}>{n}</button>
    {/each}
    <span class="quiet small" style="margin-left: 6px">Étape {etape} sur {TOTAL}</span>
  </div>

  {#if etape === 1}
    <div class="card stack">
      <div style="font-weight: 600">1. Un compte GitHub (gratuit)</div>
      <p style="margin: 0">
        Ton suivi est rangé dans un dépôt privé sur GitHub : un dossier en ligne que seuls toi et ton prof (ton IA)
        utilisez. L'appli s'en sert pour synchroniser tes appareils.
      </p>
      <p class="quiet small" style="margin: 0">
        Tu as déjà un compte ? Indique juste ton nom d'utilisateur ci-dessous et passe à la suite.
      </p>
      <a class="btn sm" href="https://github.com/signup" target="_blank" rel="noopener">Créer un compte sur GitHub ↗</a>
      <label class="stack" style="gap: 6px">
        Ton nom d'utilisateur GitHub
        <input
          type="text"
          bind:value={compte}
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          placeholder="ex. v2ashome"
        />
        <span class="quiet small">Celui qui s'affiche dans l'adresse de ton profil : github.com/<b>ton-nom</b>.</span>
      </label>
    </div>
  {:else if etape === 2}
    <div class="card stack">
      <div style="font-weight: 600">2. Ton dépôt privé</div>
      <p style="margin: 0">Le bouton ouvre GitHub avec le nom et la visibilité déjà choisis. Sur la page :</p>
      <ol class="etapes">
        <li>Vérifie le nom : <code>{DEPOT_DEFAUT}</code>.</li>
        <li>Vérifie que <b>Private</b> est coché.</li>
        <li>Active <b>Add README</b> (le dépôt ne doit pas être vide).</li>
        <li>Si GitHub demande un algorithme de hachage (« hash algorithm »), laisse <b>SHA-1</b>.</li>
        <li>Appuie sur <b>Create repository</b>.</li>
      </ol>
      <a class="btn primary" href={urlNouveauDepot()} target="_blank" rel="noopener">Créer le dépôt sur GitHub ↗</a>
      <p class="quiet small" style="margin: 0">
        Tu peux choisir un autre nom : tu colleras simplement le bon lien à l'étape 4.
      </p>
    </div>
  {:else if etape === 3}
    <div class="card stack">
      <div style="font-weight: 600">3. Ta clé d'accès</div>
      <p style="margin: 0">
        La clé autorise l'appli à lire et écrire ton dépôt, et rien d'autre. Le bouton ouvre GitHub avec le nom, la
        durée (1 an) et le droit d'écriture déjà remplis. Sur la page :
      </p>
      <ol class="etapes">
        <li>
          <b>Repository access</b> : choisis <b>Only select repositories</b>, puis sélectionne
          <code>{DEPOT_DEFAUT}</code>.
        </li>
        <li><b>Permissions</b> : vérifie que <b>Contents</b> est sur <b>Read and write</b>.</li>
        <li>Appuie sur <b>Generate token</b>, puis copie la clé (elle commence par <code>github_pat_</code>).</li>
      </ol>
      <a class="btn primary" href={urlNouvelleCle()} target="_blank" rel="noopener">Créer la clé sur GitHub ↗</a>
      <p class="quiet small" style="margin: 0">
        GitHub ne montre la clé qu'une fois : range-la dans ton gestionnaire de mots de passe. Elle te servira sur
        chaque appareil. Ne la donne à personne, pas même à une IA. Note la date d'expiration : dans un an, tu en
        créeras une nouvelle de la même façon.
      </p>
    </div>
  {:else}
    <div class="card stack">
      <div style="font-weight: 600">4. Relier l'appli</div>
      <label class="stack" style="gap: 6px">
        Lien de ton dépôt
        <input
          type="text"
          value={lienDepot}
          oninput={(e) => (depot = e.currentTarget.value)}
          autocomplete="off"
          autocapitalize="none"
          spellcheck="false"
          placeholder="https://github.com/v2ashome/{DEPOT_DEFAUT}"
        />
        <span class="quiet small">Copie l'adresse de la page de ton dépôt sur GitHub et colle-la ici.</span>
      </label>
      <label class="stack" style="gap: 6px">
        Clé d'accès
        <input type="password" bind:value={cle} autocomplete="off" placeholder="github_pat_…" />
        <span class="quiet small">Elle reste sur cet appareil et n'est envoyée qu'à GitHub.</span>
      </label>
      <button class="btn primary" onclick={terminer} disabled={busy || !cle.trim() || !lienDepot || !net.online}>
        {busy ? 'Connexion…' : 'Relier'}
      </button>
      {#if !net.online}<div class="small quiet">Il faut une connexion pour cette étape.</div>{/if}
      {#if msg}<div class="small" style="color: var(--bad)">{msg}</div>{/if}
      <p class="quiet small" style="margin: 0">Ensuite, tu crées ton profil : ton prénom et ton premier instrument.</p>
    </div>
  {/if}
</main>
<nav class="bar">
  {#if etape > 1}
    <button class="btn" onclick={() => aller(etape - 1)}>‹ Retour</button>
  {:else}
    <button class="btn" onclick={() => go(profil() ? 'reglages' : 'home')}>Quitter</button>
  {/if}
  {#if etape < TOTAL}
    <button class="btn primary" onclick={() => aller(etape + 1)}>Suivant ›</button>
  {/if}
</nav>

<style>
  .dot {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--quiet);
    font-size: 14px;
  }
  .dot.fait {
    border-color: var(--ok);
    color: var(--ok);
  }
  .dot.ici {
    border-color: var(--accent);
    background: var(--accent);
    color: var(--accent-ink);
    font-weight: 600;
  }
  .etapes {
    margin: 0;
    padding-left: 22px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  code {
    overflow-wrap: anywhere;
  }
</style>
