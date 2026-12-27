<script>
  // Enregistrer une prise au micro et la réécouter. Le son reste sur l'appareil.
  import { onMount, onDestroy } from 'svelte';
  import { ajouterPrise, lireIndex, choisirMime, formatDuree, DUREE_MAX_S } from '../lib/audio.ts';
  import PriseLigne from './PriseLigne.svelte';

  /** contexte : { profil, instrument, seance, num, titre } ; filtre : quelles prises afficher. */
  let {
    contexte,
    filtre = (p) => p.seance === contexte.seance && p.num === contexte.num,
    onenregistre = () => {},
  } = $props();

  let etat = $state('pret'); // pret | demande | enregistre | erreur
  let erreur = $state('');
  let ecoule = $state(0);
  let niveau = $state(0);
  let prises = $state([]);
  let rec = null;
  let flux = null;
  let ctx = null;
  let debut = 0;
  let iv = null;
  let morceaux = [];

  async function recharger() {
    prises = (await lireIndex())
      .filter((p) => p.profil === contexte.profil && filtre(p))
      .sort((a, b) => b.date.localeCompare(a.date));
  }
  onMount(recharger);

  async function demarrer() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      etat = 'erreur';
      erreur = 'Ce navigateur ne sait pas enregistrer. Utilise Chrome (Android) ou Chrome / Edge (PC).';
      return;
    }
    etat = 'demande';
    try {
      // Sans traitement de la voix : on garde le son de l'instrument tel quel.
      flux = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      etat = 'erreur';
      erreur =
        e?.name === 'NotAllowedError'
          ? 'Micro refusé : autorise-le dans les réglages du navigateur (icône à gauche de l’adresse), puis réessaie.'
          : 'Micro introuvable ou déjà utilisé par une autre appli.';
      return;
    }
    const mime = choisirMime((m) => MediaRecorder.isTypeSupported(m));
    rec = new MediaRecorder(flux, mime ? { mimeType: mime, audioBitsPerSecond: 96000 } : undefined);
    morceaux = [];
    rec.ondataavailable = (ev) => ev.data.size && morceaux.push(ev.data);
    rec.onstop = terminer;
    rec.start(1000);
    debut = Date.now();
    ecoule = 0;
    etat = 'enregistre';
    // Indicateur de niveau : montre que le micro entend bien.
    try {
      ctx = new AudioContext();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      ctx.createMediaStreamSource(flux).connect(an);
      const buf = new Float32Array(an.fftSize);
      iv = setInterval(() => {
        ecoule = (Date.now() - debut) / 1000;
        an.getFloatTimeDomainData(buf);
        let s = 0;
        for (const v of buf) s += v * v;
        niveau = Math.min(1, Math.sqrt(s / buf.length) * 6);
        if (ecoule >= DUREE_MAX_S) arreter();
      }, 100);
    } catch {
      iv = setInterval(() => {
        ecoule = (Date.now() - debut) / 1000;
        if (ecoule >= DUREE_MAX_S) arreter();
      }, 250);
    }
  }

  function arreter() {
    if (rec && rec.state !== 'inactive') rec.stop();
    clearInterval(iv);
    flux?.getTracks().forEach((t) => t.stop());
    ctx?.close().catch(() => {});
    ctx = null;
    niveau = 0;
  }

  async function terminer() {
    const dureeS = (Date.now() - debut) / 1000;
    const son = new Blob(morceaux, { type: rec?.mimeType || 'audio/webm' });
    morceaux = [];
    etat = 'pret';
    if (!son.size || dureeS < 0.5) return;
    await ajouterPrise(
      {
        id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        ...contexte,
        date: new Date(debut).toISOString(),
        dureeS,
        taille: son.size,
        mime: son.type,
      },
      son,
    );
    await recharger();
    onenregistre();
  }

  // Quitter l'écran pendant l'enregistrement garde ce qui a été enregistré.
  onDestroy(arreter);
</script>

<div class="stack" style="gap: 8px">
  <div class="row" style="gap: 10px">
    {#if etat === 'enregistre'}
      <button class="btn sm rec on" onclick={arreter} aria-label="Arrêter l'enregistrement">■ Arrêter</button>
      <span class="chrono">{formatDuree(ecoule)}</span>
      <div class="vu" aria-hidden="true"><div style="width: {Math.round(niveau * 100)}%"></div></div>
    {:else}
      <button class="btn sm rec" onclick={demarrer} disabled={etat === 'demande'}>● Enregistrer</button>
      <span class="quiet small">{prises.length ? `${prises.length} prise${prises.length > 1 ? 's' : ''}` : ''}</span>
    {/if}
  </div>
  {#if etat === 'erreur'}<div class="small" style="color: var(--bad)">{erreur}</div>{/if}
  {#each prises as p (p.id)}
    <PriseLigne prise={p} onsuppr={recharger} />
  {/each}
</div>

<style>
  .rec {
    color: var(--bad);
    border-color: var(--bad);
  }
  .rec.on {
    background: var(--bad);
    color: #fff;
  }
  .chrono {
    font-variant-numeric: tabular-nums;
    font-size: 18px;
  }
  .vu {
    flex: 1;
    height: 8px;
    border-radius: 4px;
    background: var(--line);
    overflow: hidden;
  }
  .vu div {
    height: 100%;
    background: var(--ok);
    transition: width 0.1s;
  }
</style>
