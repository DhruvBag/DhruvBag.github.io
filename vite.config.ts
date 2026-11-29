import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { assetManifest } from './vite-plugins/assetManifest.js';
import { basisTranscoder } from './vite-plugins/basisTranscoder.js';
import { seoFromContent } from './vite-plugins/seoFromContent.js';

// Minimal typing for the one env read below (the config isn't compiled with @types/node).
declare const process: { env: Record<string, string | undefined> };

/**
 * Public base path. "/" locally and for a <user>.github.io repo; "/<repo>/" for a project
 * site. The GitHub Pages workflow sets VITE_BASE_PATH — the only place it's defined.
 */
function basePath(): string {
  const raw = process.env.VITE_BASE_PATH?.trim() || '/';
  return `/${raw.replace(/^\/+|\/+$/g, '')}/`.replace(/\/+/g, '/');
}

export default defineConfig({
  base: basePath(),
  plugins: [react(), tailwindcss(), assetManifest(), basisTranscoder(), seoFromContent()],
  build: {
    target: 'es2022',
    // Rapier inlines its WASM (~2 MB) into one module, so its chunk is large by nature.
    // It only loads with the 3D city, never in Recruiter Mode.
    chunkSizeWarningLimit: 2600,
    rolldownOptions: {
      output: {
        // Split the 3D vendors so they cache independently of app code.
        codeSplitting: {
          // Don't drag shared deps (React, zustand…) into these chunks: the entry must stay
          // free of 3D code so Recruiter Mode never downloads it.
          includeDependenciesRecursively: false,
          groups: [
            { name: 'rapier', test: /node_modules[\\/]@dimforge/ },
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            {
              name: 'postfx',
              test: /node_modules[\\/](postprocessing|@react-three[\\/]postprocessing)/,
            },
            {
              name: 'r3f',
              test: /node_modules[\\/](@react-three[\\/](fiber|drei|rapier)|three-stdlib|troika|camera-controls|maath)/,
            },
          ],
        },
      },
    },
  },
});
