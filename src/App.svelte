<script lang="ts">
  import { onMount } from 'svelte';
  import { fade } from 'svelte/transition';
  import { creerMoteur } from './rendu/instance';
  import { progression } from './etat/progression.svelte';
  import { ui } from './etat/interface.svelte';
  import Atelier from './actes/Atelier.svelte';
  import Naissance from './actes/Naissance.svelte';
  import Univers from './actes/Univers.svelte';
  import Toi from './actes/Toi.svelte';
  import Simplifie from './actes/Simplifie.svelte';
  import Fiche from './composants/Fiche.svelte';
  import Menu from './composants/Menu.svelte';

  let toile: HTMLCanvasElement;
  let pret = $state(false), sansWebgl = $state(false);

  onMount(() => {
    const m = creerMoteur(toile);
    sansWebgl = !m.demarrer();
    pret = true;
    return () => m.arreter();
  });
  $effect(() => {
    document.documentElement.classList.toggle('calme', progression.calme);
    if (pret) creerSiPresent();
  });
  function creerSiPresent() { const m = (window as unknown as { __moteur?: { calme: boolean } }).__moteur; if (m) m.calme = progression.calme; }
  // Chaque acte commence en haut de page.
  $effect(() => { void ui.page; window.scrollTo(0, 0); });
</script>

<canvas bind:this={toile} aria-hidden="true"></canvas>

{#if pret}
  {#key ui.page}
    <main in:fade={{ duration: 900 }}>
      {#if ui.page === 'naissance'}<Naissance />
      {:else if ui.page === 'atelier'}<Atelier />
      {:else if ui.page === 'univers'}<Univers />
      {:else if ui.page === 'toi'}<Toi />
      {:else}<Simplifie />{/if}
    </main>
  {/key}
{/if}

<button class={['menu', { efface: ui.silence }]} onclick={() => (ui.menu = true)} aria-label="Menu">
  <svg viewBox="0 0 20 20" width="20" height="20" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h14M3 10h14M3 14h14" /></svg>
</button>
{#if sansWebgl}<p class="alerte" role="alert">Ton navigateur n’affiche pas WebGL : les textes et le tableau marchent, mais pas les étoiles.</p>{/if}
{#if ui.menu}<Menu />{/if}
{#if ui.fiche !== null}{#key ui.fiche}<Fiche z={ui.fiche} />{/key}{/if}

<style>
  canvas { position: fixed; inset: 0; width: 100vw; height: 100dvh; display: block; z-index: -1; }
  main { position: relative; }
  .menu { position: fixed; top: 10px; right: 14px; width: 44px; height: 44px; display: grid; place-items: center; z-index: 20; border-radius: 50%; color: var(--doux); transition: opacity 0.6s; }
  .menu:hover { color: var(--texte); background: var(--voile); }
  .efface { opacity: 0; }
  .alerte { position: fixed; top: 0; left: 0; right: 60px; padding: 0.8rem 1rem; font-size: 0.9rem; color: var(--chaud); }
</style>
