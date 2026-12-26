<script lang="ts">
  import { parZ } from '../donnees/elements';
  import { ORDRE, ORIGINES } from '../donnees/origines';
  import { SOURCES } from '../donnees/sources';
  import { progression } from '../etat/progression.svelte';
  import { ui } from '../etat/interface.svelte';
  import Icone from './Icone.svelte';
  import Feuille from './Feuille.svelte';

  let { z }: { z: number } = $props();
  const e = $derived(parZ(z));
  const parts = $derived(ORDRE.filter((o) => e.parts[o]).map((o) => ({ ...ORIGINES[o], part: e.parts[o]!, gagnee: progression.s.collection[z]?.includes(o) ?? false })));
  const humain = $derived(!!e.parts.hu);
</script>

<Feuille titre={e.nom} fermer={() => (ui.fiche = null)}>
  <header>
    <div class="symbole" style:--c={parts[0].couleur}>{e.symbole}</div>
    <div><h2>{e.nom}</h2><p class="petit-texte">Élément numéro {z}</p></div>
  </header>
  <p class="recit vie">{e.quotidien}</p>
  {#if !humain}
    <div class="barre" aria-hidden="true">
      {#each parts as p (p.id)}<i class="motif motif-{p.id}" style:--c={p.couleur} style:flex={p.part}></i>{/each}
    </div>
  {/if}
  <ul>
    {#each parts as p (p.id)}
      <li>
        <span class="icone" style:color={p.couleur}><Icone o={p.id} taille={20} /></span>
        <div>
          <strong>{p.nom}{#if !humain && parts.length > 1}<em> : environ {p.part} %</em>{/if}</strong>
          <p>{p.phrase}</p>
          {#if !humain}<p class={['etat', { oui: p.gagnee }]}>{p.gagnee ? '● Offert à l’Univers dans ta partie' : '○ Pas encore offert'}</p>{/if}
        </div>
      </li>
    {/each}
  </ul>
  {#if e.note}<p class="petit-texte">{e.note}</p>{/if}
  {#if e.debattu}<p class="petit-texte">{parts.length > 1 ? 'Le partage exact est encore débattu.' : 'La part exacte de cette origine est encore débattue.'}</p>{/if}
  <p class="petit-texte source">Source : {#if SOURCES[e.source]}{const s = $derived(SOURCES[e.source])}<a href={'url' in s ? s.url : undefined} target="_blank" rel="noreferrer">{s.titre}</a>{/if}</p>
</Feuille>

<style>
  header { display: flex; gap: 1rem; align-items: center; margin-bottom: 0.9rem; }
  .symbole { width: 64px; height: 64px; display: grid; place-items: center; font: 600 1.7rem var(--net); border-radius: 10px; border: 1px solid var(--c); background: color-mix(in srgb, var(--c) 22%, transparent); flex: none; }
  h2 { font-size: 1.8rem; line-height: 1.15; }
  .vie { font-size: 1.2rem; line-height: 1.4; margin-bottom: 1rem; }
  .barre { display: flex; height: 16px; border-radius: 5px; overflow: hidden; margin-bottom: 0.9rem; gap: 2px; }
  ul { list-style: none; padding: 0; display: grid; gap: 0.8rem; margin-bottom: 0.9rem; }
  li { display: flex; gap: 0.7rem; }
  li p { font-size: 0.9rem; color: var(--doux); }
  strong { font-weight: 600; } em { font-style: normal; font-weight: 400; }
  .icone { margin-top: 2px; }
  .etat.oui { color: var(--chaud); }
  .petit-texte + .petit-texte { margin-top: 0.4rem; }
  .source { font-size: 0.78rem; }
</style>
