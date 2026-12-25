import { defineConfig } from 'vite';
// The second game (La Poste des neiges): its own page, its own build, nothing shared with La Doublure.
export default defineConfig({ base: './', build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' }, server: { hmr: false } });
