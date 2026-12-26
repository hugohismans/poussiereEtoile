<script lang="ts">
  import type { Origine } from '../donnees/origines';
  let { o, taille = 16 }: { o: Origine; taille?: number } = $props();
</script>

<svg viewBox="0 0 16 16" width={taille} height={taille} fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true">
  {#if o === 'bb'}
    <circle cx="8" cy="8" r="1.6" fill="currentColor" stroke="none" /><path d="M8 1.5v2.6M8 11.9v2.6M1.5 8h2.6M11.9 8h2.6M3.4 3.4l1.8 1.8M10.8 10.8l1.8 1.8M12.6 3.4l-1.8 1.8M5.2 10.8l-1.8 1.8" />
  {:else if o === 'rc'}
    <path d="M1.5 14.5 9 7M9 7l1-4.5M9 7l4.5-1M9 7l4 3.6" /><circle cx="9" cy="7" r="1.5" fill="currentColor" stroke="none" />
  {:else if o === 'mo'}
    <circle cx="8" cy="8" r="2" fill="currentColor" stroke="none" /><circle cx="8" cy="8" r="5.8" stroke-dasharray="1.2 2.6" />
  {:else if o === 'ma'}
    <path d="M8 1.2 9.7 6l5.1-.2-4.1 3 1.7 4.9L8 10.8l-4.4 2.9 1.7-4.9-4.1-3L6.3 6z" fill="currentColor" stroke-linejoin="round" />
  {:else if o === 'nb'}
    <circle cx="8" cy="8" r="2.6" /><path d="M8 1.2v2M8 12.8v2M14.8 8h-2M3.2 8h-2" />
  {:else if o === 'ns'}
    <circle cx="5" cy="8" r="2.4" fill="currentColor" stroke="none" /><circle cx="11" cy="8" r="2.4" fill="currentColor" stroke="none" /><path d="M3 3.2C5.4.9 10.6.9 13 3.2M3 12.8c2.4 2.3 7.6 2.3 10 0" />
  {:else}
    <path d="M6 1.8h4M6.7 2v4L3 12.6c-.5 1 .1 1.6 1 1.6h8c.9 0 1.5-.6 1-1.6L9.3 6V2M5 10h6" />
  {/if}
</svg>
