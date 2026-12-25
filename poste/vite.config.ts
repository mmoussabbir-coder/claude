import { defineConfig } from 'vite';
// The second game (Poste restante): its own page, its own build, nothing shared with La Doublure.
export default defineConfig({ base: './', build: { outDir: 'dist', emptyOutDir: true, target: 'es2022' }, server: { hmr: false } });
