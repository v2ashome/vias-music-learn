<script>
  import { go, instrument } from '../lib/store.svelte.ts';
  import { net } from '../lib/sync.svelte.ts';
  import { parseReply } from '../lib/ia.ts';
  import { promptActuel, planEnregistrement, enregistrer, debriefsSansBilan } from '../lib/ia-apply.ts';

  const prompt = $derived(promptActuel());
  const attente = $derived(debriefsSansBilan());
  let copie = $state('');
  let voir = $state(false);
  let reponse = $state('');
  const lu = $derived(reponse.trim() ? parseReply(reponse) : null);
  const plan = $derived(lu ? planEnregistrement(lu) : null);
  let busy = $state(false);
  let fait = $state('');
  let err = $state('');

  async function copier() {
    try {
      await navigator.clipboard.writeText(prompt);
      copie = 'Copié. Colle-le dans ta conversation avec ton IA.';
    } catch {
      voir = true;
      copie = 'Copie automatique impossible : sélectionne le texte ci-dessous et copie-le.';
    }
  }
  async function coller() {
    try {
      reponse = await navigator.clipboard.readText();
    } catch {
      err = 'Lecture du presse-papiers refusée : colle la réponse dans le champ (appui long › Coller).';
    }
  }
  async function valider() {
    busy = true;
    err = '';
    try {
      await enregistrer(lu);
      fait = net.online
        ? "Enregistré dans ton dépôt. La nouvelle séance est sur l'accueil."
        : "Enregistré sur l'appareil. L'envoi au dépôt partira dès que le réseau revient.";
      reponse = '';
    } catch (e) {
      err = e.message;
    } finally {
      busy = false;
    }
  }
</script>

<main class="main">
  <h1>Avec ton IA</h1>
  <p class="quiet small" style="margin: -8px 0 0">
    {instrument()?.nom} · fonctionne avec n'importe quelle IA (ChatGPT, Gemini, Claude, Mistral…), sans connecteur.
  </p>

  <div class="card stack">
    <div style="font-weight: 600">1. Copier le message pour l'IA</div>
    <p class="quiet small" style="margin: 0">
      {attente.length
        ? `Il contient ${attente.length} débrief${attente.length > 1 ? 's' : ''} à commenter (${attente.map((d) => d.seance).join(', ')}), l'état de ton suivi et les consignes de réponse.`
        : "Aucun nouveau débrief : le message contient l'état de ton suivi et les consignes, pour préparer une séance ou en parler."}
    </p>
    <button class="btn primary" onclick={copier}>Copier le message</button>
    {#if copie}<div class="small" style="color: var(--ok)">{copie}</div>{/if}
    <button class="btn sm" onclick={() => (voir = !voir)}>{voir ? 'Masquer' : 'Voir'} le message</button>
    {#if voir}<textarea readonly rows="10" style="font-size: 12px" onfocus={(e) => e.currentTarget.select()}
        >{prompt}</textarea
      >{/if}
  </div>

  <div class="card stack">
    <div style="font-weight: 600">2. Coller sa réponse</div>
    <p class="quiet small" style="margin: 0">
      Réponds d'abord à ses questions dans ta conversation. Quand elle a donné son bilan et la séance, copie sa réponse
      entière avec son bouton « Copier » et colle-la ici.
    </p>
    <button class="btn sm" onclick={coller}>Coller depuis le presse-papiers</button>
    <textarea bind:value={reponse} rows="6" placeholder="Réponse de l'IA…"></textarea>
    {#if plan}
      <ul class="small" style="margin: 0; padding-left: 18px">
        {#if plan.bilan}<li>Bilan de {plan.bilan.seance}</li>{/if}
        {#if plan.seance}<li>
            Séance {plan.seance.id} : {plan.seance.exercices.length} exercice{plan.seance.exercices.length > 1
              ? 's'
              : ''}
          </li>{/if}
        {#if plan.etat}<li>État du suivi mis à jour</li>{/if}
        {#if plan.journal}<li>Nouvelle entrée du journal</li>{/if}
        {#if plan.bibliotheque}<li>
            Bibliothèque : {plan.bibliotheque.morceaux.length} morceau{plan.bibliotheque.morceaux.length > 1 ? 'x' : ''}
          </li>{/if}
      </ul>
      {#each plan.avertissements as a, k (k)}<div class="small quiet">{a}</div>{/each}
      {#each plan.erreurs as e, k (k)}<div class="small" style="color: var(--bad)">{e}</div>{/each}
      <button
        class="btn primary"
        onclick={valider}
        disabled={busy ||
          plan.erreurs.length > 0 ||
          !(plan.bilan || plan.seance || plan.etat || plan.journal || plan.bibliotheque)}
      >
        Enregistrer dans le dépôt
      </button>
    {/if}
    {#if fait}<div class="small" style="color: var(--ok)">{fait}</div>{/if}
    {#if err}<div class="small" style="color: var(--bad)">{err}</div>{/if}
  </div>
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go('home')}>Accueil</button>
</nav>
