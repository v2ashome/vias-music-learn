<script>
  // Manche dessiné (1re corde en haut, comme une tablature) : les doigts se déplacent d'une étape à l'autre.
  import { onDestroy } from 'svelte';
  import { DOIGTS, plage } from '../lib/presentation.ts';

  /** manche : { cases?, corde?, pas_ms?, etapes: [{ nom, doigts, muettes? }] } */
  let { manche } = $props();

  const NOMS = ['Mi', 'Si', 'Sol', 'Ré', 'La', 'Mi'];
  const G = 44; // bord gauche du manche
  const L = 294; // largeur des cases dessinées
  const Y = (s) => 22 + (s - 1) * 34;

  const p = $derived(plage(manche));
  const fw = $derived(L / (p[1] - p[0] + 1));
  const X = (c) => G + (c - p[0] + 0.5) * fw;
  const cases = $derived(Array.from({ length: p[1] - p[0] + 1 }, (_, k) => p[0] + k));
  const doigts = $derived(DOIGTS.filter((d) => manche.etapes.some((e) => e.doigts?.[d])));
  const pillW = $derived(Math.min(84, fw - 14));

  let i = $state(0);
  let derniere = {}; // dernière position de chaque doigt, pour qu'il disparaisse sur place
  let iv = null;
  $effect(() => {
    const n = manche.etapes.length;
    const pas = manche.pas_ms || 2000;
    i = 0;
    clearInterval(iv);
    if (n > 1) iv = setInterval(() => (i = (i + 1) % n), pas);
    return () => clearInterval(iv);
  });
  onDestroy(() => clearInterval(iv));

  const etape = $derived(manche.etapes[i] ?? manche.etapes[0]);
  function pos(d) {
    const at = etape.doigts?.[d];
    if (at && at[1] > 0) derniere[d] = at;
    const q = at && at[1] > 0 ? at : derniere[d] || [manche.corde || 3, p[0]];
    return { x: X(q[1]), y: Y(q[0]) - (at && at[1] > 0 ? 0 : 10), visible: !!(at && at[1] > 0) };
  }
  const eteinte = (s) => (manche.corde ? manche.corde !== s : !!etape.muettes?.includes(s));
</script>

<svg viewBox="0 0 344 232" role="img" aria-label="Manche, cases {p[0]} à {p[1]}, corde de Mi aigu en haut">
  <rect x={G} y="6" width={L} height="202" rx="4" class="bois" />
  {#if p[0] === 1}<rect x={G - 4} y="6" width="6" height="202" class="sillet" />{/if}
  {#each cases as c (c)}
    <line x1={G + (c - p[0] + 1) * fw} x2={G + (c - p[0] + 1) * fw} y1="6" y2="208" class="frette" />
    <text class="nm" x={X(c)} y="227">case {c}</text>
  {/each}
  {#each NOMS as n, j (j)}
    <g class:off={eteinte(j + 1)}>
      <line x1={G} x2={G + L} y1={Y(j + 1)} y2={Y(j + 1)} class="corde" stroke-width={1.2 + j * 0.6} />
      <text class="nm" x="18" y={Y(j + 1) + 5}>{n}</text>
    </g>
  {/each}
  {#each doigts as d (d)}
    {@const q = pos(d)}
    <g class="pill" style="transform: translate({q.x}px, {q.y}px); opacity: {q.visible ? 1 : 0}">
      <rect x={-pillW / 2} y="-14" width={pillW} height="28" rx="14" />
      <text y="5">{pillW < 70 ? d.slice(0, 3) + '.' : d}</text>
    </g>
  {/each}
</svg>
<div class="seq" aria-live="off">
  {#each manche.etapes as e, k (k)}
    <span class:on={k === i}>{e.nom}</span>
  {/each}
</div>

<style>
  svg {
    width: 100%;
    height: auto;
    display: block;
  }
  .bois {
    fill: var(--tab-bg);
    stroke: var(--line);
  }
  .sillet {
    fill: var(--ink);
  }
  .frette {
    stroke: var(--quiet);
    stroke-width: 3;
    opacity: 0.6;
  }
  .corde {
    stroke: var(--ink);
    opacity: 0.8;
  }
  .off {
    opacity: 0.25;
  }
  .nm {
    fill: var(--quiet);
    font-size: 14px;
    font-weight: 600;
    text-anchor: middle;
  }
  .pill {
    transition:
      transform 0.6s ease,
      opacity 0.4s;
  }
  .pill rect {
    fill: var(--accent);
  }
  .pill text {
    fill: var(--accent-ink);
    font-size: 14px;
    font-weight: 600;
    text-anchor: middle;
  }
  .seq {
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
  }
  .seq span {
    flex: 1;
    min-width: 36px;
    text-align: center;
    padding: 9px 4px;
    border-radius: 8px;
    font-weight: 700;
    font-size: 17px;
    color: var(--quiet);
    white-space: nowrap;
  }
  .seq .on {
    background: var(--accent);
    color: var(--accent-ink);
  }
  @media (prefers-reduced-motion: reduce) {
    .pill {
      transition: none;
    }
  }
</style>
