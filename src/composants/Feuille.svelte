<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onMount } from 'svelte';

  /** Panneau modal : monte du bas sur téléphone, à droite sur grand écran. */
  let { titre, fermer, large = false, children }: { titre: string; fermer: () => void; large?: boolean; children: Snippet } = $props();
  let boite: HTMLDialogElement;
  onMount(() => { boite.showModal(); return () => boite.close(); });
</script>

<dialog class={{ large }} bind:this={boite} aria-label={titre}
  oncancel={(e) => { e.preventDefault(); fermer(); }}
  onclick={(e) => { if (e.target === boite) fermer(); }}>
  <div class="contenu">
    <button class="fermer" onclick={fermer} aria-label="Fermer">
      <svg viewBox="0 0 16 16" width="16" height="16" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 3l10 10M13 3 3 13" /></svg>
    </button>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    position: fixed; margin: auto 24px auto auto; width: min(400px, 100vw); max-width: 100vw; max-height: calc(100dvh - 48px); padding: 0; color: inherit;
    border: 1px solid var(--trait); border-radius: 18px; background: #0b0d17; overflow: auto; overscroll-behavior: contain;
    animation: entrer 0.35s ease-out;
  }
  dialog::backdrop { background: rgb(2 3 7 / 0.6); }
  .contenu { padding: 1.4rem 1.4rem 1.6rem; position: relative; }
  .large { width: min(1180px, calc(100vw - 48px)); margin: auto; }
  .fermer { position: sticky; float: right; top: 0.6rem; width: 44px; height: 44px; margin: -0.6rem -0.6rem 0 0; display: grid; place-items: center; color: var(--doux); z-index: 5; background: #0b0d17; border-radius: 50%; }
  .fermer:hover { color: var(--texte); }
  @keyframes entrer { from { opacity: 0; transform: translateY(16px); } }
  @media (max-width: 819px) {
    dialog, .large { width: 100vw; margin: auto 0 0; border-radius: 18px 18px 0 0; border-width: 1px 0 0; max-height: 86dvh; }
  }
</style>
