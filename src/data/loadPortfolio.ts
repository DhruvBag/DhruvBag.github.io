import type { z } from 'zod';
import { portfolioSchema, referenceIssues, type Portfolio } from './schema';
import { withBasePaths } from './basePaths';
import { asset } from '../utils/asset';

/** Site-relative path of the content file (resolved against the base path when fetched). */
export const PORTFOLIO_PATH = '/data/portfolio.json';

export interface PortfolioIssue {
  /** Human-readable field path, e.g. `projects[2].marker.district`. */
  path: string;
  message: string;
}

export type LoadResult =
  { ok: true; data: Portfolio } | { ok: false; title: string; issues: PortfolioIssue[] };

export function formatPath(path: readonly PropertyKey[]): string {
  let out = '';
  for (const part of path) {
    if (typeof part === 'number') out += `[${part}]`;
    else out += out ? `.${String(part)}` : String(part);
  }
  return out || '(root)';
}

function friendlyMessage(message: string): string {
  if (/received undefined$/.test(message)) return 'this field is required but missing';
  return message.replace(/^Invalid input: /, '');
}

function toIssues(error: z.ZodError): PortfolioIssue[] {
  return error.issues.map((issue) => ({
    path: formatPath(issue.path),
    message: friendlyMessage(issue.message),
  }));
}

export function parsePortfolio(raw: unknown): LoadResult {
  const result = portfolioSchema.safeParse(raw);
  if (result.success) return { ok: true, data: result.data };
  // Zod skips cross-field checks when basic fields fail, so run them on a loose pass too
  // and report every problem at once instead of making the editor fix them in rounds.
  const issues = toIssues(result.error);
  const seen = new Set(issues.map((i) => `${i.path}|${i.message}`));
  for (const extra of referenceIssues(raw)) {
    if (!seen.has(`${extra.path}|${extra.message}`)) issues.push(extra);
  }
  return { ok: false, title: 'portfolio.json has invalid fields', issues };
}

/** Fetch, parse and validate the content file; local paths in it get the site's base path. */
export async function loadPortfolio(path: string = PORTFOLIO_PATH): Promise<LoadResult> {
  const url = asset(path);
  let res: Response;
  try {
    // Default caching so the <link rel="preload"> in index.html is reused.
    res = await fetch(url);
  } catch (err) {
    return {
      ok: false,
      title: 'Could not reach portfolio.json',
      issues: [{ path: url, message: err instanceof Error ? err.message : 'network error' }],
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      title: 'Could not load portfolio.json',
      issues: [{ path: url, message: `HTTP ${res.status} ${res.statusText}` }],
    };
  }

  let raw: unknown;
  try {
    raw = await res.json();
  } catch (err) {
    return {
      ok: false,
      title: 'portfolio.json is not valid JSON',
      issues: [
        {
          path: url,
          message:
            err instanceof SyntaxError
              ? `${err.message} — check for trailing commas or missing quotes.`
              : 'could not parse file',
        },
      ],
    };
  }

  const result = parsePortfolio(raw);
  return result.ok ? { ok: true, data: withBasePaths(result.data) } : result;
}
