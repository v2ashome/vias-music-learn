<script>
  /** Petite courbe d'évolution ; les valeurs sont aussi données en texte à côté. */
  let { points = [], label = '' } = $props();
  const W = 120;
  const H = 32;
  const geo = $derived.by(() => {
    const v = points.map((p) => p.valeur);
    if (v.length < 2) return null;
    const min = Math.min(...v);
    const max = Math.max(...v);
    const span = max - min || 1;
    const xy = v.map((y, i) => [(i / (v.length - 1)) * (W - 6) + 3, H - 4 - ((y - min) / span) * (H - 8)]);
    return { d: xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' '), last: xy.at(-1) };
  });
</script>

{#if geo}
  <svg width={W} height={H} viewBox="0 0 {W} {H}" role="img" aria-label={label}>
    <path
      d={geo.d}
      fill="none"
      stroke="var(--accent)"
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
    <circle cx={geo.last[0]} cy={geo.last[1]} r="3" fill="var(--accent)" />
  </svg>
{/if}
