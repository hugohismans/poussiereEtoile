<script lang="ts">
  import type { Origine } from '../donnees/origines';
  import { ui } from '../etat/interface.svelte';
  import Feuille from './Feuille.svelte';
  import Legende from './Legende.svelte';
  import Tableau from './Tableau.svelte';
  let { niveau, enFabrication }: { niveau: (z: number, o: Origine) => number; enFabrication?: Set<number> } = $props();
</script>

<Feuille titre="Tableau périodique" large fermer={() => (ui.tableauGrand = false)}>
  <h2>D’où vient chaque atome</h2>
  <p class="petit-texte aide">Touche une case. <span>Fais glisser pour voir la suite.</span></p>
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div class="glisse" tabindex="0" role="region" aria-label="Tableau, défile sur les côtés">
    <div class="toile"><Tableau large {niveau} {enFabrication} choisir={(z) => (ui.fiche = z)} /></div>
  </div>
  <Legende />
</Feuille>

<style>
  h2 { font-size: 1.5rem; }
  .aide { margin-bottom: 0.8rem; }
  .aide span { display: none; }
  .glisse { overflow-x: auto; margin: 0 -1.4rem 1rem; padding: 6px 1.4rem; }
  .toile { min-width: 860px; }
  @media (max-width: 960px) { .aide span { display: inline; } }
</style>
