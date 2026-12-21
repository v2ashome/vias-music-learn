<script>
  // Champ de texte avec bouton de dictée (navigateur) ; la dictée s'arrête si le champ disparaît.
  import { onDestroy } from 'svelte';
  import { dictationAvailable, startDictation } from '../lib/device.js';

  let { value = $bindable(''), label = 'Note', placeholder = '', rows = 3, onchange = () => {} } = $props();
  let listening = $state(false);
  let error = $state('');
  let stopFn = null;

  function dictate() {
    if (listening) {
      stopFn?.();
      return;
    }
    error = '';
    listening = true;
    stopFn = startDictation({
      onText: (txt) => {
        value = value ? `${value.trimEnd()} ${txt}` : txt;
        onchange();
      },
      onEnd: () => (listening = false),
      onError: (err) => {
        error =
          err === 'network'
            ? 'La dictée du navigateur a besoin du réseau. Utilise le micro du clavier (Gboard), qui marche hors ligne.'
            : err === 'not-allowed'
              ? 'Micro refusé : autorise-le dans les réglages du navigateur.'
              : `Dictée interrompue (${err}).`;
        listening = false;
      },
    });
  }
  onDestroy(() => stopFn?.());
</script>

<div class="row" style="align-items: flex-start; gap: 8px">
  <textarea style="flex: 1" {rows} bind:value oninput={onchange} aria-label={label} {placeholder}></textarea>
  {#if dictationAvailable}
    <button
      class="btn sm"
      class:outline={listening}
      aria-label="Dicter : {label}"
      aria-pressed={listening}
      onclick={dictate}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        aria-hidden="true"
      >
        <rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10a7 7 0 0 0 14 0M12 17v5" />
      </svg>
      {listening ? 'Stop' : ''}
    </button>
  {/if}
</div>
{#if error}<div class="small" style="color: var(--bad)">{error}</div>{/if}
