// Bakes SEO tags into index.html from public/data/portfolio.json at build/dev time, so
// crawlers and link previews see real content without running JavaScript.
// Optional: set SITE_URL to the site's origin (e.g. https://dhruvbag.github.io) for absolute
// og:url / og:image URLs; the base path is appended automatically.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** @returns {import('vite').Plugin} */
export function seoFromContent() {
  let publicDir = '';
  let base = '/';
  return {
    name: 'seo-from-content',
    configResolved(config) {
      publicDir = config.publicDir;
      base = config.base;
    },
    transformIndexHtml(html) {
      let data;
      try {
        data = JSON.parse(readFileSync(join(publicDir, 'data/portfolio.json'), 'utf8'));
      } catch {
        return html; // invalid JSON is reported in the app; keep the plain shell here
      }
      const meta = data.meta ?? {};
      const profile = data.profile ?? {};
      const site = (process.env.SITE_URL ?? '').replace(/\/+$/, '');
      const exists = (p) =>
        typeof p === 'string' && p.startsWith('/') && existsSync(join(publicDir, p));
      // Site paths from the JSON ("/images/og.jpg") → under the base ("/portfolio/images/og.jpg").
      const withBase = (p) => (p.startsWith('/') ? base + p.slice(1) : p);
      const abs = (p) => (site ? site + withBase(p) : withBase(p));

      const title = meta.siteTitle ?? profile.name ?? 'Portfolio';
      const description = meta.description ?? profile.tagline ?? '';
      const tags = [
        `<meta name="description" content="${esc(description)}" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:title" content="${esc(title)}" />`,
        `<meta property="og:description" content="${esc(description)}" />`,
        site ? `<meta property="og:url" content="${esc(site + base)}" />` : '',
        exists(meta.ogImage)
          ? `<meta property="og:image" content="${esc(abs(meta.ogImage))}" />`
          : '',
        `<meta name="twitter:card" content="${exists(meta.ogImage) ? 'summary_large_image' : 'summary'}" />`,
        data.theme?.background
          ? `<meta name="theme-color" content="${esc(data.theme.background)}" />`
          : '',
        exists(meta.favicon)
          ? `<link rel="icon" href="${esc(withBase(meta.favicon))}" />`
          : '<link rel="icon" href="data:," />',
      ].filter(Boolean);

      const person = {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: profile.name,
        jobTitle: profile.title || undefined,
        description: profile.bio || undefined,
        address: profile.location
          ? { '@type': 'PostalAddress', addressLocality: profile.location }
          : undefined,
        sameAs: (data.contact ?? []).map((c) => c.url).filter((u) => /^https?:/.test(u)),
      };
      // Escape "<" so content can never close the script tag.
      const jsonLd = JSON.stringify(person).replace(/</g, '\\u003c');
      tags.push(`<script type="application/ld+json">${jsonLd}</script>`);

      const noscript = `<noscript><main style="font-family:system-ui;max-width:40rem;margin:3rem auto;padding:0 1rem;color:#fff">
      <h1>${esc(profile.name ?? title)}</h1><p>${esc(profile.title ?? '')}</p><p>${esc(profile.bio ?? description)}</p>
      <p>This portfolio needs JavaScript.</p></main></noscript>`;

      return html
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`)
        .replace(/\s*<meta name="description"[^>]*>/, '')
        .replace(/\s*<!-- Blank icon[^>]*-->\s*<link rel="icon"[^>]*>/, '')
        .replace('</head>', `    ${tags.join('\n    ')}\n  </head>`)
        .replace('<div id="root"></div>', `<div id="root"></div>\n    ${noscript}`);
    },
  };
}
