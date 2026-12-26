<script lang="ts">
  import { onMount } from 'svelte';
  import { SIMPLIFICATIONS } from '../donnees/simplifications';
  import { SOURCES, type Source } from '../donnees/sources';
  import { ui } from '../etat/interface.svelte';
  import { Ciel } from '../rendu/effets';
  import { moteur } from '../rendu/instance';

  const sources = Object.values(SOURCES) as Source[];
  const LECTURE = { extrait: 'Contrôlée sur un extrait en ligne', reference: 'Référence connue, page non relue', calcul: 'Calculée dans ce projet' };
  onMount(() => { const m = moteur(), c = new Ciel(200, 9); m.vider(); m.tick = () => c.dessiner(m, 0.35); return () => m.vider(); });
</script>

<article>
  <h1>Ce qui est simplifié</h1>
  <p class="recit">Tout ici s’appuie sur des travaux publiés. Mais pour tenir dans un écran, il a fallu couper, arrondir et choisir.</p>
  <dl>{#each SIMPLIFICATIONS as s (s.titre)}<div><dt>{s.titre}</dt><dd>{s.texte}</dd></div>{/each}</dl>
  <h2>Les sources</h2>
  <ul>
    {#each sources as s (s.titre)}
      <li>{#if s.url}<a href={s.url} target="_blank" rel="noreferrer">{s.titre}</a>{:else}<strong>{s.titre}</strong>{/if}<p>{s.pour}</p><small>{LECTURE[s.lecture]}</small></li>
    {/each}
  </ul>
  <button class="bouton plein" onclick={() => ui.aller('atelier')}>Aller à l’atelier</button>
</article>

<style>
  article { max-width: 720px; margin: 0 auto; padding: 84px 1.4rem 5rem; background: rgb(4 5 10 / 0.55); }
  h1 { font-size: clamp(2rem, 6vw, 2.8rem); line-height: 1.15; margin-bottom: 0.8rem; } h2 { font-size: 1.8rem; margin: 3rem 0 1rem; }
  .recit { font-size: 1.25rem; margin-bottom: 2rem; }
  dl { display: grid; gap: 1.3rem; } dt { font-weight: 600; margin-bottom: 0.15rem; } dd { margin: 0; color: #c3c7d3; }
  ul { list-style: none; padding: 0; display: grid; gap: 1.1rem; margin-bottom: 2.5rem; } li { overflow-wrap: anywhere; } li p { color: #c3c7d3; font-size: 0.95rem; } small { color: var(--doux); }
</style>
