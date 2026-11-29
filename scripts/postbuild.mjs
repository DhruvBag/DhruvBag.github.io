// Runs after `vite build`. Cross-platform (plain Node, no shell commands).
//  - dist/404.html: GitHub Pages serves it for unknown paths, so a direct visit or refresh
//    on /simple (or any future route) loads the app, which then reads location.pathname.
//  - dist/.nojekyll: stops GitHub Pages running Jekyll, which would drop files/folders
//    starting with "_".
import { copyFileSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = join(process.cwd(), 'dist');
const index = join(dist, 'index.html');
if (!existsSync(index)) {
  console.error('postbuild: dist/index.html not found — run vite build first.');
  process.exit(1);
}
copyFileSync(index, join(dist, '404.html'));
writeFileSync(join(dist, '.nojekyll'), '');
console.log('postbuild: wrote dist/404.html and dist/.nojekyll');
