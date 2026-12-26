<script lang="ts">
  import { LIAISON } from '../donnees/etoiles';
  /** Énergie de liaison par nucléon. `a` : masse de l'atome où en est l'étoile. */
  let { a, petit = false }: { a: number; petit?: boolean } = $props();
  /** En grand, l'échelle verticale est agrandie autour du sommet pour bien voir la pente changer de sens. */
  const points = $derived(petit ? LIAISON : LIAISON.filter((p) => p.a >= 4));
  const bas = $derived(petit ? 0 : 6.6);

  const L = 400, H = $derived(petit ? 130 : 196);
  const m0 = $derived(petit ? 1 : 2);
  const X = $derived((m: number) => 14 + (Math.sqrt(m) - m0) / (Math.sqrt(245) - m0) * (L - 28));
  const Y = $derived((e: number) => H - 26 - ((e - bas) / (8.8 - bas)) * (H - 62));
  const trace = $derived(points.map((p, i) => `${i ? 'L' : 'M'}${X(p.a).toFixed(1)} ${Y(p.mev).toFixed(1)}`).join(''));
  const energie = (m: number) => {
    const i = LIAISON.findIndex((p) => p.a >= m);
    if (i <= 0) return LIAISON[0].mev;
    const [p, q] = [LIAISON[i - 1], LIAISON[i]];
    return p.mev + (q.mev - p.mev) * (m - p.a) / (q.a - p.a);
  };
  const xFer = $derived(X(56));
</script>

<figure>
  <svg viewBox="0 0 {L} {H}" role="img" aria-label="Fusionner libère de l'énergie jusqu'aux environs du fer. Au-delà, cela en coûte.">
    <defs>
      <linearGradient id="gain" x1="0" x2="1"><stop offset="0" stop-color="#ffcf9a" stop-opacity="0.02" /><stop offset="1" stop-color="#ffcf9a" stop-opacity="0.2" /></linearGradient>
    </defs>
    <path d="{trace.slice(0, trace.indexOf(`L${X(62).toFixed(1)}`))}L{xFer} {H - 26}L{X(points[0].a)} {H - 26}Z" fill="url(#gain)" />
    <line x1={xFer} x2={xFer} y1="24" y2={H - 26} stroke="#ece8df" stroke-opacity="0.35" stroke-dasharray="2 4" />
    <line x1="14" x2={L - 14} y1={H - 26} y2={H - 26} stroke="#ece8df" stroke-opacity="0.18" />
    <path d={trace} fill="none" stroke="#ece8df" stroke-width="1.8" stroke-linejoin="round" />
    {#each points.filter((p) => p.symbole && p.symbole !== 'Ne') as p (p.a)}
      <circle cx={X(p.a)} cy={Y(p.mev)} r="2.4" fill="#04050a" stroke="#ece8df" stroke-width="1.2" />
      <text x={X(p.a)} y={H - 10} class={['el', { fer: p.symbole === 'Fe' }]}>{p.symbole}</text>
    {/each}
    <text x={(14 + xFer) / 2} y="16" class="zone gain">fusionner libère de l’énergie</text>
    <text x={(xFer + L - 10) / 2} y="16" class="zone">au-delà, ça en coûte</text>
    <g style:transform="translate({X(a)}px, {Y(energie(a))}px)" class="repere"><circle r="10" fill="#ff7f50" opacity="0.3" /><circle r="5" fill="#ffb27a" /></g>
  </svg>
</figure>

<style>
  svg { width: 100%; display: block; overflow: visible; }
  .el { font: 600 12px var(--net); fill: var(--doux); text-anchor: middle; } .fer { fill: #fff; }
  .zone { font: 500 12px var(--net); fill: var(--doux); text-anchor: middle; } .gain { fill: var(--chaud); }
  .repere { transition: transform 1.6s cubic-bezier(0.3, 0, 0.2, 1); }
</style>
