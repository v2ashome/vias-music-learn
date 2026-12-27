<script>
  // Une prise : écouter, partager (ou télécharger), supprimer.
  import { onDestroy } from 'svelte';
  import { lireSon, supprimerPrise, formatDuree, nomFichier } from '../lib/audio.ts';

  let { prise, detail = '', onsuppr = () => {} } = $props();
  let url = $state('');
  let lecture = $state(false);
  let audio = $state(null);
  let erreur = $state('');

  async function charger() {
    if (url) return true;
    const son = await lireSon(prise.id);
    if (!son) {
      erreur = 'Son introuvable sur cet appareil.';
      return false;
    }
    url = URL.createObjectURL(son);
    return true;
  }

  async function ecouter() {
    if (lecture) return audio?.pause();
    if (!(await charger())) return;
    await Promise.resolve();
    audio?.play();
  }

  async function partager() {
    const son = await lireSon(prise.id);
    if (!son) return;
    const fichier = new File([son], nomFichier(prise), { type: son.type || prise.mime });
    if (navigator.canShare?.({ files: [fichier] })) {
      try {
        await navigator.share({ files: [fichier], title: prise.titre });
      } catch {
        /* partage annulé */
      }
      return;
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(fichier);
    a.download = fichier.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }

  async function supprimer() {
    if (!confirm('Supprimer cet enregistrement ? Il sera effacé de cet appareil.')) return;
    await supprimerPrise(prise.id);
    onsuppr(prise.id);
  }

  onDestroy(() => url && URL.revokeObjectURL(url));

  const heure = $derived(
    new Date(prise.date).toLocaleString('fr-FR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
  );
</script>

<div class="prise">
  <button class="btn sm play" onclick={ecouter} aria-label={lecture ? 'Pause' : `Écouter la prise de ${heure}`}>
    {lecture ? '❚❚' : '▶'}
  </button>
  <div class="info">
    <div>{heure} · {formatDuree(prise.dureeS)}</div>
    {#if detail}<div class="quiet small ellipsis">{detail}</div>{/if}
    {#if erreur}<div class="small" style="color: var(--bad)">{erreur}</div>{/if}
  </div>
  <button class="btn sm ico-sm" onclick={partager} aria-label="Partager ou télécharger">⤴</button>
  <button class="btn sm ico-sm" style="color: var(--bad)" onclick={supprimer} aria-label="Supprimer">✕</button>
  {#if url}
    <audio
      bind:this={audio}
      src={url}
      onplay={() => (lecture = true)}
      onpause={() => (lecture = false)}
      onended={() => (lecture = false)}
    ></audio>
  {/if}
</div>

<style>
  .prise {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 6px 0;
  }
  .info {
    flex: 1;
    min-width: 0;
  }
  .play {
    width: 52px;
    padding: 0;
    font-size: 16px;
  }
  .ico-sm {
    width: 44px;
    padding: 0;
  }
  .ellipsis {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
