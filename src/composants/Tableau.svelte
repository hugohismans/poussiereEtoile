<script lang="ts">
  import { ELEMENTS, position } from '../donnees/elements';
  import { ORDRE, ORIGINES, type Origine } from '../donnees/origines';

  interface Props {
    /** Avancement de chaque part, de 0 (éteinte) à 1 (offerte à l'Univers). */
    niveau: (z: number, o: Origine) => number;
    /** Éléments fabriqués dans l'étoile en cours, pas encore offerts. */
    enFabrication?: Set<number>;
    /** Si présent, seules ces cases restent vives. */
    accent?: Set<number> | null;
    /** Version miniature : un seul grand bouton. */
    compact?: boolean;
    /** Cases larges, avec le numéro et le nom. */
    large?: boolean;
    /** Un quart de tour : périodes en colonnes, familles en lignes. */
    tourne?: boolean;
    /** Le tableau principal reçoit les atomes en vol. */
    principal?: boolean;
    choisir: (z: number | null) => void;
  }
  let { niveau, enFabrication, accent = null, compact = false, large = false, tourne = false, principal = false, choisir }: Props = $props();

  const cases = ELEMENTS.map((e) => ({ ...e, ...position(e.z), segments: ORDRE.filter((o) => e.parts[o]).map((o) => ({ o, part: e.parts[o]! })) }));
</script>

<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div class={['tableau', { compact, large, tourne }]} id={principal ? 'tableau' : undefined}
  role={compact ? 'button' : 'group'} tabindex={compact ? 0 : undefined}
  aria-label={compact ? 'Tableau périodique. Toucher pour agrandir.' : 'Tableau périodique'}
  onclick={compact ? () => choisir(null) : undefined}
  onkeydown={compact ? (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choisir(null); } } : undefined}>
  {#each cases as c (c.z)}
    {const total = $derived(c.segments.reduce((s, g) => s + niveau(c.z, g.o) * g.part, 0) / 100)}
    {const humain = $derived(!!c.parts.hu)}
    {const fab = $derived(enFabrication?.has(c.z) ?? false)}
    <svelte:element this={compact ? 'span' : 'button'} class={['case', { allumee: total > 0, humain, fab, estompe: accent && !accent.has(c.z), accent: accent?.has(c.z) }]} data-z={c.z} role={compact ? undefined : 'button'}
     
      data-etat={humain ? 'humain' : fab ? 'fabrique' : total > 0 ? 'offert' : 'eteint'}
      style:grid-column={tourne ? c.lig : c.col} style:grid-row={tourne ? c.col : c.lig} style:--f={Math.min(1, Math.max(0.12, total * 3))} style:--halo={ORIGINES[(c.segments.find((g) => niveau(c.z, g.o) > 0.02) ?? c.segments[0]).o].couleur}
      aria-label={compact ? undefined : `${c.nom}, ${humain ? 'humain ou traces' : total > 0 ? 'offert à l’Univers' : fab ? 'fabriqué dans l’étoile' : 'éteint'}`}
      onclick={compact ? undefined : () => choisir(c.z)}>
      <span class="parts">
        {#each c.segments as g (g.o)}
          <i class="motif motif-{g.o}" style:flex={g.part} style:--c={ORIGINES[g.o].couleur} style:opacity={humain ? 0.55 : niveau(c.z, g.o) * 0.62}></i>
        {/each}
      </span>
      {#if large}<small class="num">{c.z}</small>{/if}
      <b>{c.symbole}</b>
      {#if large}<small class="nom">{c.nom}</small>{/if}
    </svelte:element>
  {/each}
</div>

<style>
  .tableau {
    --g: 2px;
    display: grid; grid-template-columns: repeat(18, minmax(0, 1fr)); gap: var(--g); width: 100%;
    grid-template-rows: repeat(7, auto) 6px repeat(2, auto); container-type: inline-size; user-select: none;
  }
  .compact { --g: 1.5px; cursor: pointer; }
  .case {
    position: relative; aspect-ratio: 1; display: grid; place-items: center; border-radius: 3px; overflow: visible;
    background: rgb(150 165 215 / 0.055); box-shadow: inset 0 0 0 1px rgb(170 185 230 / 0.1); transition: opacity 0.8s, transform 0.3s;
    font-family: var(--net);
  }
  .compact .case { border-radius: 2px; }
  button.case:hover { transform: scale(1.12); z-index: 3; }
  .case.humain { background: none; box-shadow: none; }
  .parts { position: absolute; inset: 0; display: flex; border-radius: inherit; overflow: hidden; }
  .parts i { transition: opacity 1.4s ease-out; }
  .compact .motif-hu { border-width: 0.5px; }
  b { position: relative; font-weight: 600; font-size: clamp(8px, 2.05cqw, 24px); line-height: 1; color: #757c92; transition: color 1s; letter-spacing: -0.01em; }
  .humain b { font-weight: 450; color: #7d8496; }
  .allumee b { color: #fff; text-shadow: 0 0 3px #04050a, 0 0 2px #04050a, 0 0 1px #04050a; }
  .allumee::after {
    content: ''; position: absolute; inset: 0; border-radius: inherit; pointer-events: none; opacity: var(--f, 1);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--halo) 75%, white 10%), 0 0 10px -1px color-mix(in srgb, var(--halo) 60%, transparent);
    animation: naitre 1.8s ease-out;
  }
  @keyframes naitre { from { box-shadow: inset 0 0 0 1px white, 0 0 34px 8px var(--halo); } }
  .fab::before {
    content: ''; position: absolute; inset: -1px; border-radius: 4px; border: 1.5px dashed #ffe2bd; z-index: 2;
    animation: pouls 1.5s ease-in-out infinite;
  }
  .fab b { color: #ffe2bd; }
  @keyframes pouls { 50% { opacity: 0.25; transform: scale(0.9); } }
  .estompe { opacity: 0.22; }
  .accent { z-index: 2; }
  .accent::after { box-shadow: inset 0 0 0 1px #fff, 0 0 16px 1px var(--halo); }
  .large { --g: 3px; grid-template-rows: repeat(7, auto) 12px repeat(2, auto); }
  .large .case { border-radius: 5px; }
  .large b { font-size: clamp(15px, 1.75cqw, 22px); }
  small { position: relative; color: var(--doux); font-size: 9px; line-height: 1; }
  .large .num { position: absolute; top: 4px; left: 5px; }
  .large .nom { position: absolute; bottom: 4px; left: 2px; right: 2px; text-align: center; overflow: hidden; text-overflow: clip; white-space: nowrap; font-size: clamp(7px, 0.72cqw, 9.5px); }
  @container (max-width: 859px) { .large .nom { display: none; } }
  .tourne { grid-template-columns: repeat(7, minmax(0, 1fr)) 6px repeat(2, minmax(0, 1fr)); grid-template-rows: repeat(18, auto); }
  .tourne .case { aspect-ratio: 1.22; }
  .tourne .num { top: 3px; left: 3px; font-size: 8px; }
  .tourne b { margin-top: 5px; }
  .large .allumee small { color: #fff; text-shadow: 0 0 3px #04050a, 0 0 2px #04050a; }
</style>
