// Plain JS (no @types/node needed); types live in assetManifest.d.ts.
import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const FILE = 'asset-manifest.json';

/** @param {string} dir @param {string} [root] @returns {string[]} */
function listFiles(dir, root = dir) {
  let out = [];
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.')) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out = out.concat(listFiles(full, root));
    else out.push('/' + relative(root, full).split(sep).join('/'));
  }
  return out;
}

/**
 * Publishes `/asset-manifest.json`: every file under `public/`. The app checks it before
 * loading optional assets named in portfolio.json (portrait, models, artwork…), so a
 * missing file is skipped quietly instead of producing a 404.
 * Dev: computed per request (new files show up on reload). Build: emitted once.
 * @returns {import('vite').Plugin}
 */
export function assetManifest() {
  let publicDir = '';
  return {
    name: 'asset-manifest',
    configResolved(config) {
      publicDir = config.publicDir;
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== `/${FILE}`) return next();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(publicDir ? listFiles(publicDir) : []));
      });
    },
    generateBundle() {
      if (!publicDir) return;
      this.emitFile({
        type: 'asset',
        fileName: FILE,
        source: JSON.stringify(listFiles(publicDir)),
      });
    },
  };
}
