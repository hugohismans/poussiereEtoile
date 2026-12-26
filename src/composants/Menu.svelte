<script lang="ts">
  import { progression } from '../etat/progression.svelte';
  import { ui, type Page } from '../etat/interface.svelte';
  import Feuille from './Feuille.svelte';

  let confirme = $state(false);
  const actes: { p: Page; nom: string; sous: string }[] = [
    { p: 'naissance', nom: 'Le Big Bang', sous: 'Les premiers atomes' },
    { p: 'atelier', nom: 'L’atelier d’étoiles', sous: 'Allume des étoiles, récolte des atomes' },
    { p: 'univers', nom: 'L’Univers en accéléré', sous: '13,8 milliards d’années en une minute et demie' },
    { p: 'toi', nom: 'Et toi ?', sous: 'De quoi tu es fait' },
  ];
  function recommencer() {
    if (!confirme) { confirme = true; return; }
    progression.recommencer(); ui.aller('naissance'); window.scrollTo(0, 0);
  }
</script>

<Feuille titre="Menu" fermer={() => (ui.menu = false)}>
  <h2>Poussière d’étoiles</h2>
  <nav>
    {#each actes as a, i (a.p)}
      <button class={{ ici: ui.page === a.p }} aria-current={ui.page === a.p ? 'page' : undefined} onclick={() => ui.aller(a.p)}>
        <span class="num">{i + 1}</span><span><strong>{a.nom}</strong><small>{a.sous}</small></span>
      </button>
    {/each}
  </nav>
  <div class="bas">
    <button class="ligne" onclick={() => ui.aller('simplifie')}>Ce qui est simplifié, et les sources</button>
    <label class="ligne"><span>Réduire les animations</span><input type="checkbox" role="switch" checked={progression.calme} onchange={(e) => (progression.calme = e.currentTarget.checked)} /></label>
    <button class={['ligne', { alerte: confirme }]} onclick={recommencer}>{confirme ? 'Tout effacer ? Touche encore pour confirmer' : 'Recommencer depuis le début'}</button>
  </div>
</Feuille>

<style>
  h2 { font-size: 1.6rem; margin-bottom: 1rem; }
  nav { display: grid; gap: 0.25rem; margin-inline: -0.6rem; }
  nav button { display: flex; gap: 0.9rem; align-items: center; text-align: left; padding: 0.7rem 0.6rem; border-radius: 12px; }
  nav button:hover, .ici { background: rgb(190 200 235 / 0.08); }
  .num { font: 300 1.5rem var(--recit); color: var(--chaud); width: 1.4rem; text-align: center; }
  strong, small { display: block; } strong { font-weight: 550; } small { color: var(--doux); font-size: 0.85rem; }
  .bas { border-top: 1px solid var(--trait); margin-top: 1rem; padding-top: 0.6rem; }
  .ligne { display: flex; justify-content: space-between; align-items: center; width: 100%; min-height: 44px; text-align: left; cursor: pointer; }
  .ligne:hover { color: var(--chaud); }
  .alerte { color: #ff9d7a; }
  input { appearance: none; width: 42px; height: 24px; border-radius: 12px; border: 1px solid var(--trait); background: rgb(190 200 235 / 0.1); position: relative; cursor: pointer; }
  input::after { content: ''; position: absolute; inset: 3px auto 3px 3px; width: 16px; border-radius: 50%; background: var(--doux); transition: transform 0.2s; }
  input:checked { background: rgb(255 207 154 / 0.35); } input:checked::after { transform: translateX(18px); background: var(--chaud); }
</style>
