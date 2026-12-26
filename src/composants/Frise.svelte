<script lang="ts">
  import type { VieEtoile } from '../modele/etoile';
  import { duree } from '../modele/format';
  /** Les étapes de la vie de l'étoile. La hauteur des barres suit la durée réelle (échelle logarithmique). */
  let { vie, i, u }: { vie: VieEtoile; i: number; u: number } = $props();
  const NOMS: Record<string, string> = { H: 'H', rouge: 'Géante', He: 'He', agb: 'Souffle', nebuleuse: 'Nuage', extinction: 'Fin', C: 'C', Ne: 'Ne', O: 'O', Si: 'Si', fer: 'Fe' };
  const etapes = $derived(vie.phases.filter((p) => p.id !== 'fer'));
  const h = (d: number) => 4 + Math.max(0, (Math.log10(d) + 2.5) / 15) * 34;
</script>

<ol>
  {#each etapes as p, k (p.id)}
    <li class={{ fait: k < i, ici: k === i }} aria-current={k === i ? 'step' : undefined}>
      <span class="barre" style:height="{h(p.duree)}px"><i style:width="{k < i ? 100 : k === i ? u * 100 : 0}%"></i></span>
      <b>{NOMS[p.id]}</b><small>{k <= i ? duree(p.duree, 1).replace(' d’années', ' d’ans') : ''}</small>
    </li>
  {/each}
</ol>

<style>
  ol { list-style: none; padding: 0; display: flex; gap: 5px; align-items: flex-end; }
  li { flex: 1; min-width: 0; color: #757c92; font-size: 0.8rem; line-height: 1.2; }
  .barre { display: block; background: rgb(190 200 235 / 0.12); border-radius: 3px; overflow: hidden; }
  .barre i { display: block; height: 100%; background: var(--chaud); }
  .fait .barre i { opacity: 0.45; }
  .fait { color: var(--doux); } .ici { color: var(--texte); }
  b { display: block; font-weight: 600; margin-top: 5px; }
  small { display: block; font-size: 0.7rem; height: 2.5em; overflow: hidden; }
  @media (max-width: 819px) { small { display: none; } }
</style>
