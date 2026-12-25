import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

// Chemin de base : relatif par défaut, donc le site marche sous n'importe quel
// dossier (GitHub Pages sert /poussiereEtoile/). BASE_PATH permet de le forcer.
export default defineConfig({
  base: process.env.BASE_PATH ?? './',
  plugins: [svelte()],
  build: { target: 'es2022' },
  test: { include: ['tests/**/*.test.ts'] },
});
