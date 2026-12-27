<script>
  import { onMount } from 'svelte';
  import { go, profil } from '../lib/store.svelte.ts';
  import { lireIndex, grouper, placeUtilisee, formatTaille } from '../lib/audio.ts';
  import PriseLigne from '../components/PriseLigne.svelte';
  import Enregistreur from '../components/Enregistreur.svelte';

  const p = profil();
  let groupes = $state([]);
  let total = $state(0);
  let place = $state(null);

  async function recharger() {
    const index = await lireIndex();
    const miennes = index.filter((x) => x.profil === p?.id);
    groupes = grouper(index, p?.id ?? '');
    total = miennes.reduce((a, x) => a + x.taille, 0);
    place = await placeUtilisee();
  }
  onMount(recharger);
</script>

<main class="main">
  <h1>Mes enregistrements</h1>
  <p class="quiet small" style="margin: 0">
    Ils restent sur cet appareil et ne sont pas envoyés au suivi. Pour en garder un ou l'envoyer à quelqu'un, utilise ⤴
    (partager ou télécharger).
  </p>

  <div class="card stack" style="gap: 8px">
    <div style="font-weight: 600">Enregistrement libre</div>
    <Enregistreur
      contexte={{
        profil: p?.id ?? '',
        instrument: p?.instrument ?? null,
        seance: null,
        num: null,
        titre: 'Enregistrement libre',
      }}
      filtre={() => false}
      onenregistre={recharger}
    />
  </div>

  {#each groupes as g (g.titre)}
    <div class="card" style="padding: 10px 16px">
      <div style="font-weight: 600; margin-bottom: 4px">{g.titre}</div>
      {#each g.prises as x (x.id)}
        <PriseLigne prise={x} detail={x.seance ? x.titre.replace(/^[^·]*·\s*/, '') : ''} onsuppr={recharger} />
      {/each}
    </div>
  {:else}
    <p class="quiet">
      Aucun enregistrement pour l'instant. Pendant un exercice, ouvre « S'enregistrer et se réécouter ».
    </p>
  {/each}

  <p class="quiet small">
    {`Place utilisée par tes enregistrements : ${formatTaille(total)}`}{place
      ? ` · libre pour l'appli sur l'appareil : ${formatTaille(Math.max(0, place.quota - place.usage))}`
      : ''}. Une minute pèse environ 0,7 Mo.
  </p>
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
