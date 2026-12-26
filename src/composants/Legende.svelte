<script lang="ts">
  import { ORDRE, ORIGINES } from '../donnees/origines';
  import Icone from './Icone.svelte';
</script>

<ul>
  {#each ORDRE as o (o)}
    <li><i class="motif motif-{o}" style:--c={ORIGINES[o].couleur}></i><span style:color={ORIGINES[o].couleur}><Icone {o} /></span>{ORIGINES[o].nom}</li>
  {/each}
</ul>

<style>
  ul { list-style: none; padding: 0; display: flex; flex-wrap: wrap; gap: 0.35rem 1.1rem; font-size: 0.8125rem; color: var(--texte); }
  li { display: flex; align-items: center; gap: 0.4rem; }
  i { width: 18px; height: 14px; border-radius: 3px; flex: none; }
  span { display: flex; }
</style>
