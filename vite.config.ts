import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(({mode}) => {
  // `--mode demo`: the free demo (chapters 1 to 4), see src/game/demo.ts.
  const demo = mode === 'demo';
  // `--mode essai`: only the trial page of the two faces, see src/trial.
  const trial = mode === 'essai';
  return {
    base: demo || trial || process.env.ELECTRON_BUILD === '1' ? './' : '/',
    define: {__GP_DEMO__: JSON.stringify(demo)},
    plugins: [
      react(),
      tailwindcss(),
      demo && {
        name: 'demo-build',
        // The demo has no level editor and no shared levels: leaving them out also leaves out the online
        // account service, so the demo never connects to anything.
        load: (id: string): string | null => {
          const screen = /\/src\/components\/(LevelEditor|ShareLevelModal|OnlineLobbyModal)\.tsx$/.exec(id)?.[1];
          return screen ? `export const ${screen} = () => null;` : null;
        },
        transformIndexHtml: (html: string): string =>
          html
            .replace(/<title>.*?<\/title>/, '<title>Gravity Protocol — Démo</title>')
            .replace(/^.*<meta (?:name="description"|property="og:|name="twitter:).*\n/gm, ''),
        // Pictures no longer used by the game: they would double the size of the demo.
        closeBundle: () => fs.rmSync(path.resolve(__dirname, 'build/demo/assets/aistudio'), {recursive: true, force: true}),
      },
      trial && {
        name: 'trial-build',
        // The game's other pages and pictures have nothing to do in the trial.
        closeBundle: () => fs.rmSync(path.resolve(__dirname, 'build/essai/assets/aistudio'), {recursive: true, force: true}),
      },
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: trial ? {outDir: 'build/essai', rollupOptions: {input: path.resolve(__dirname, 'essai.html')}} : {},
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      allowedHosts: true as const,
      warmup: {
        clientFiles: ['./src/main.tsx', './src/App.tsx', './src/index.css'],
      },
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
    preview: {
      allowedHosts: true as const,
    },
  };
});
