<script>
  // Manche de guitare dessiné, orienté comme une tablature : 1re corde (Mi aigu) en haut, sillet à gauche.
  import { GUITARE_STANDARD } from '../lib/pitch.ts';

  /**
   * @typedef {{ corde: number, case: number, ton: 'ask' | 'ok' | 'bad', texte?: string }} Marque
   * @type {{
   *   caseMax: number,
   *   actives?: number[],
   *   cible?: number | null,
   *   marques?: Marque[],
   *   onTap?: ((corde: number, c: number) => void) | null,
   * }}
   */
  let { caseMax, actives = [1, 2, 3, 4, 5, 6], cible = null, marques = [], onTap = null } = $props();

  const cordes = [...GUITARE_STANDARD].sort((a, b) => a.num - b.num);
  const ESP = 30; // écart entre deux cordes
  const HAUT = 14;
  const NOM_X = 14;
  const VIDE_X = 44;
  const SILLET = 66;
  const fw = $derived(caseMax <= 5 ? 62 : caseMax <= 7 ? 48 : 34);
  const W = $derived(SILLET + caseMax * fw + 10);
  const H = HAUT + ESP * 5 + 40;
  const y = (num) => HAUT + (num - 1) * ESP;
  const xCase = (c) => (c === 0 ? VIDE_X : SILLET + (c - 0.5) * fw);
  const reperes = $derived([3, 5, 7, 9, 12].filter((c) => c <= caseMax));
  const cases = $derived(Array.from({ length: caseMax + 1 }, (_, c) => c));
</script>

<svg viewBox="0 0 {W} {H}" class="manche" role="img" aria-label="Manche de guitare, cases 0 à {caseMax}">
  <rect x={SILLET} y={HAUT - 8} width={W - SILLET - 10} height={ESP * 5 + 16} rx="4" class="bois" />
  {#each reperes as c (c)}
    {#if c === 12}
      <circle cx={xCase(c)} cy={HAUT + ESP * 1.5} r="5" class="repere" />
      <circle cx={xCase(c)} cy={HAUT + ESP * 3.5} r="5" class="repere" />
    {:else}
      <circle cx={xCase(c)} cy={HAUT + ESP * 2.5} r="5" class="repere" />
    {/if}
  {/each}
  <line x1={SILLET} x2={SILLET} y1={HAUT - 8} y2={HAUT + ESP * 5 + 8} class="sillet" />
  {#each cases.slice(1) as c (c)}
    <line x1={SILLET + c * fw} x2={SILLET + c * fw} y1={HAUT - 8} y2={HAUT + ESP * 5 + 8} class="frette" />
  {/each}
  {#each cordes as k (k.num)}
    <line
      x1={VIDE_X - 14}
      x2={W - 10}
      y1={y(k.num)}
      y2={y(k.num)}
      class="corde"
      class:off={!actives.includes(k.num)}
      class:cible={cible === k.num}
      stroke-width={1 + (k.num - 1) * 0.45}
    />
    <text x={NOM_X} y={y(k.num) + 5} class="nom" class:cible={cible === k.num}>{k.note}</text>
  {/each}
  {#each cases as c (c)}
    <text x={xCase(c)} y={HAUT + ESP * 5 + 32} class="num">{c}</text>
  {/each}
  {#each marques as m, i (i)}
    <circle cx={xCase(m.case)} cy={y(m.corde)} r="12" class="marque {m.ton}" />
    {#if m.texte}<text x={xCase(m.case)} y={y(m.corde) + 4} class="txt">{m.texte}</text>{/if}
  {/each}
  {#if onTap}
    {#each cordes as k (k.num)}
      {#if cible === null || cible === k.num}
        {#each cases as c (c)}
          <rect
            x={c === 0 ? VIDE_X - 20 : SILLET + (c - 1) * fw}
            y={y(k.num) - ESP / 2}
            width={c === 0 ? 40 : fw}
            height={ESP}
            class="zone"
            role="button"
            tabindex="0"
            aria-label="{k.nom}, case {c}"
            onclick={() => onTap(k.num, c)}
            onkeydown={(e) => (e.key === 'Enter' || e.key === ' ') && onTap(k.num, c)}
          />
        {/each}
      {/if}
    {/each}
  {/if}
</svg>

<style>
  .manche {
    width: 100%;
    height: auto;
    display: block;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .bois {
    fill: var(--tab-bg);
    stroke: var(--line);
  }
  .repere {
    fill: var(--line);
  }
  .sillet {
    stroke: var(--ink);
    stroke-width: 5;
  }
  .frette {
    stroke: var(--quiet);
    stroke-width: 2;
    opacity: 0.6;
  }
  .corde {
    stroke: var(--ink);
    opacity: 0.75;
  }
  .corde.off {
    opacity: 0.2;
  }
  .corde.cible {
    stroke: var(--accent);
    opacity: 1;
  }
  .nom {
    fill: var(--quiet);
    font-size: 13px;
    text-anchor: middle;
  }
  .nom.cible {
    fill: var(--accent);
    font-weight: 700;
  }
  .num {
    fill: var(--quiet);
    font-size: 12px;
    text-anchor: middle;
  }
  .marque.ask {
    fill: var(--accent);
  }
  .marque.ok {
    fill: var(--ok);
  }
  .marque.bad {
    fill: var(--bad);
  }
  .txt {
    fill: var(--accent-ink);
    font-size: 10px;
    font-weight: 700;
    text-anchor: middle;
    pointer-events: none;
  }
  .zone {
    fill: transparent;
    cursor: pointer;
    outline: none;
  }
  .zone:focus-visible {
    fill: var(--accent-tint);
  }
</style>
