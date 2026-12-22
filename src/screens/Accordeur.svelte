<script>
  import { onMount } from 'svelte';
  import { go, inst } from '../lib/store.svelte.ts';
  import { retourAccordeur } from '../lib/accordeur-nav.ts';
  import { detectPitch, noteProche, cordeProche, cents, mediane, GUITARE_STANDARD } from '../lib/pitch.ts';
  import { keepScreenOn } from '../lib/device.js';

  let etat = $state('attente'); // attente | ecoute | refus | erreur
  let freq = $state(null);
  let choix = $state(null); // corde choisie à la main, sinon automatique
  let derniers = [];
  const rang = (n) => (n === 1 ? '1re' : `${n}e`);

  const cible = $derived.by(() => {
    if (!freq) return null;
    if (choix) return { corde: choix, cents: cents(freq, choix.midi) };
    return cordeProche(freq);
  });
  const note = $derived(freq ? noteProche(freq) : null);
  const ecart = $derived(cible ? Math.max(-50, Math.min(50, cible.cents)) : 0);
  const juste = $derived(cible && Math.abs(cible.cents) < 5);
  const conseil = $derived(
    !cible ? '' : juste ? 'Juste' : cible.cents < 0 ? 'Trop bas : resserre' : 'Trop haut : desserre',
  );

  onMount(() => {
    let stream;
    let ctx;
    let timer;
    let stop = false;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        });
        if (stop) return stream.getTracks().forEach((t) => t.stop());
        ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const an = ctx.createAnalyser();
        an.fftSize = 4096;
        src.connect(an);
        const buf = new Float32Array(an.fftSize);
        etat = 'ecoute';
        keepScreenOn(true);
        timer = setInterval(() => {
          an.getFloatTimeDomainData(buf);
          const f = detectPitch(buf, ctx.sampleRate);
          if (f) {
            derniers = [...derniers.slice(-4), f];
            freq = mediane(derniers);
          } else if (derniers.length) {
            derniers = derniers.slice(1);
            if (!derniers.length) freq = null;
          }
        }, 80);
      } catch (e) {
        etat = e?.name === 'NotAllowedError' ? 'refus' : 'erreur';
      }
    })();
    return () => {
      stop = true;
      clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
      ctx?.close();
      // L'écran reste allumé si une séance est en cours (minuteur).
      if (!inst()?.current) keepScreenOn(false);
    };
  });
</script>

<main class="main">
  <h1>Accordeur</h1>
  {#if etat === 'refus'}
    <div class="card small" style="color: var(--bad)">
      Micro refusé. Autorise le micro pour cette appli dans les réglages du navigateur, puis rouvre l'accordeur.
    </div>
  {:else if etat === 'erreur'}
    <div class="card small" style="color: var(--bad)">Micro indisponible sur cet appareil.</div>
  {:else}
    <div class="card stack tuner" style="align-items: center; gap: 6px">
      <div class="quiet small">
        {cible
          ? `${rang(cible.corde.num)} corde · ${cible.corde.nom}`
          : etat === 'ecoute'
            ? 'Joue une corde à vide'
            : 'Ouverture du micro…'}
      </div>
      <div class="big" style="color: {juste ? 'var(--ok)' : cible ? 'var(--accent)' : 'var(--quiet)'}">
        {note ? note.nom : '–'}
      </div>
      <div
        class="gauge"
        role="meter"
        aria-valuemin="-50"
        aria-valuemax="50"
        aria-valuenow={Math.round(ecart)}
        aria-label="Écart en cents"
      >
        <div class="zone"></div>
        <div class="mid"></div>
        <div
          class="needle"
          style="left: {50 + ecart}%; background: {juste ? 'var(--ok)' : 'var(--accent)'}"
          class:off={!cible}
        ></div>
      </div>
      <div class="row between small quiet" style="width: 100%">
        <span>−50</span><span>
          {cible ? `${cible.cents > 0 ? '+' : ''}${Math.round(cible.cents)} cents` : ''}
        </span><span>+50</span>
      </div>
      <div class="conseil" style="color: {juste ? 'var(--ok)' : 'var(--ink)'}">{conseil}</div>
      {#if freq}<div class="quiet small">{freq.toFixed(1)} Hz · La = 440 Hz</div>{/if}
    </div>

    <div class="stack" style="gap: 8px">
      <div class="row between">
        <span style="font-weight: 600">Guitare, accordage standard</span>
        <button class="btn sm" class:outline={!choix} onclick={() => (choix = null)}>Auto</button>
      </div>
      <div class="cordes">
        {#each GUITARE_STANDARD as c (c.num)}
          <button
            class="btn"
            class:outline={choix ? choix.num === c.num : cible?.corde.num === c.num}
            aria-pressed={choix?.num === c.num}
            onclick={() => (choix = choix?.num === c.num ? null : c)}
          >
            <b>{c.note}</b><span class="quiet small">{rang(c.num)}</span>
          </button>
        {/each}
      </div>
      <p class="quiet small" style="margin: 0">
        En auto, l'accordeur reconnaît la corde jouée. Touche une corde pour la viser précisément (utile si elle est
        très désaccordée). Joue chaque corde seule, à vide, et laisse-la sonner.
      </p>
    </div>
  {/if}
</main>
<nav class="bar">
  <button class="btn grow" onclick={() => go(retourAccordeur())}>Retour</button>
</nav>

<style>
  .big {
    font-family: 'Space Grotesk', sans-serif;
    font-size: 72px;
    font-weight: 700;
    line-height: 1;
  }
  .gauge {
    position: relative;
    width: 100%;
    height: 34px;
    border-radius: 10px;
    background: var(--line);
    overflow: hidden;
  }
  .zone {
    position: absolute;
    left: 45%;
    width: 10%;
    top: 0;
    bottom: 0;
    background: var(--ok-tint);
  }
  .mid {
    position: absolute;
    left: 50%;
    top: 0;
    bottom: 0;
    width: 2px;
    margin-left: -1px;
    background: var(--quiet);
  }
  .needle {
    position: absolute;
    top: 3px;
    bottom: 3px;
    width: 6px;
    margin-left: -3px;
    border-radius: 3px;
    transition: left 0.12s linear;
  }
  .needle.off {
    opacity: 0;
  }
  .conseil {
    font-size: 18px;
    font-weight: 600;
    min-height: 24px;
  }
  .cordes {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 6px;
  }
  .cordes .btn {
    padding: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    min-height: 56px;
  }
</style>
