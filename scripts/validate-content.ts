// Validates public/data/portfolio.json against the app's Zod schema. Used by CI before
// building, so a typo in the content file fails the deploy instead of reaching the live site.
//   npm run validate:content            (or: tsx scripts/validate-content.ts some/other.json)
// Exit code 1 on invalid content. Missing optional files (models, images…) are only
// warnings: the site skips them gracefully.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parsePortfolio } from '../src/data/loadPortfolio';

const root = join(import.meta.dirname, '..');
const file = process.argv[2] ?? join(root, 'public/data/portfolio.json');

let raw: unknown;
try {
  raw = JSON.parse(readFileSync(file, 'utf8'));
} catch (err) {
  console.error(`✖ ${file} is not valid JSON: ${(err as Error).message}`);
  process.exit(1);
}

const result = parsePortfolio(raw);
if (!result.ok) {
  console.error(`✖ ${result.title}`);
  for (const issue of result.issues) console.error(`  - ${issue.path}: ${issue.message}`);
  process.exit(1);
}

// Warn (don't fail) about referenced site files that aren't in public/ yet.
const missing = new Set<string>();
JSON.stringify(result.data, (_key, value: unknown) => {
  if (typeof value === 'string' && /^\/[^/].*\.[a-z0-9]{2,5}$/i.test(value)) {
    if (!existsSync(join(root, 'public', value))) missing.add(value);
  }
  return value;
});
if (missing.size > 0) {
  console.warn(`⚠ ${missing.size} referenced file(s) not in public/ yet (skipped on the site):`);
  for (const m of [...missing].sort()) console.warn(`  - ${m}`);
}

const d = result.data;
console.log(
  `✔ portfolio.json is valid — ${d.districts.length} districts, ${d.experience.length} jobs, ` +
    `${d.projects.length} projects, ${d.education.length} education, ${d.npcs.length} NPCs`,
);
