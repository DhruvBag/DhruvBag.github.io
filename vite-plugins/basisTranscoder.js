// Serves three.js's Basis Universal transcoder at /basis/ (dev) and copies it into the
// build, so KTX2-compressed textures in optimised models can be decoded. The files are
// only downloaded when a model actually contains a KTX2 texture.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const FILES = ['basis_transcoder.js', 'basis_transcoder.wasm'];

/** @returns {import('vite').Plugin} */
export function basisTranscoder() {
  // three's package "exports" hide package.json, so resolve from the project root.
  let basisDir = '';
  return {
    name: 'basis-transcoder',
    configResolved(config) {
      basisDir = join(config.root, 'node_modules/three/examples/jsm/libs/basis');
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const name = req.url?.split('?')[0]?.replace(/^\/basis\//, '');
        if (!req.url?.startsWith('/basis/') || !name || !FILES.includes(name)) return next();
        res.setHeader(
          'Content-Type',
          name.endsWith('.wasm') ? 'application/wasm' : 'text/javascript',
        );
        res.end(readFileSync(join(basisDir, name)));
      });
    },
    generateBundle() {
      for (const name of FILES) {
        this.emitFile({
          type: 'asset',
          fileName: `basis/${name}`,
          source: readFileSync(join(basisDir, name)),
        });
      }
    },
  };
}
