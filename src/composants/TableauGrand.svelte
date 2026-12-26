<script lang="ts">
  import type { Origine } from '../donnees/origines';
  import { ui } from '../etat/interface.svelte';
  import Feuille from './Feuille.svelte';
  import Legende from './Legende.svelte';
  import Tableau from './Tableau.svelte';
  /** En portrait, le tableau pivote : les familles se lisent en lignes et rien n'est coupé. */
  const tourne = $derived(ui.largeur < 640 && ui.hauteur > ui.largeur);
  let { niveau, enFabrication }: { niveau: (z: number, o: Origine) => number; enFabrication?: Set<number> } = $props();
</script>

<Feuille titre="Tableau périodique" large fermer={() => (ui.tableauGrand = false)}>
  <h2>D’où vient chaque atome</h2>
  <p class="petit-texte aide">{tourne ? 'Touche une case. Le tableau est tourné d’un quart de tour pour tenir en entier.' : 'Touche une case.'}</p>
  <div class={['toile', { tourne }]}>
    <Tableau large {tourne} {niveau} {enFabrication} choisir={(z) => (ui.fiche = z)} />
  </div>
  <Legende />
</Feuille>

<style>
  h2 { font-size: 1.5rem; }
  .aide { margin-bottom: 0.8rem; }
  .toile { margin-bottom: 1.2rem; }
  .tourne { margin-inline: -0.6rem; }
</style>
