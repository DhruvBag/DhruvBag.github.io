import type { Portfolio } from '../data/schema';
import { existingAsset } from '../data/assets';

/**
 * Fill a meta tag if the build didn't already. Tags baked in at build time
 * (vite-plugins/seoFromContent.js) win: they can hold absolute URLs (og:image with
 * SITE_URL) that the browser-side content doesn't know about.
 */
function setMeta(attr: 'name' | 'property', key: string, content: string | undefined) {
  if (!content) return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (el?.content) return;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

function setLink(rel: string, href: string | undefined, id?: string) {
  if (!href) return;
  const selector = id ? `link#${id}` : `link[rel="${rel}"]`;
  let el = document.head.querySelector<HTMLLinkElement>(selector);
  if (!el) {
    el = document.createElement('link');
    el.rel = rel;
    if (id) el.id = id;
    document.head.appendChild(el);
  }
  el.href = href;
}

function googleFontsHref(heading: string, body: string): string {
  const fam = (name: string, axes = '') =>
    `family=${encodeURIComponent(name).replace(/%20/g, '+')}${axes}`;
  const families =
    heading === body
      ? [fam(body, ':wght@400;600;800')]
      : [fam(heading), fam(body, ':wght@400;600;800')];
  return `https://fonts.googleapis.com/css2?${families.join('&')}&display=swap`;
}

/** Push theme colours, fonts and SEO meta from portfolio.json into the document. */
export function applyTheme(data: Portfolio) {
  const { theme, meta } = data;
  const root = document.documentElement.style;
  root.setProperty('--theme-primary', theme.primary);
  root.setProperty('--theme-secondary', theme.secondary);
  root.setProperty('--theme-accent', theme.accent);
  root.setProperty('--theme-bg', theme.background);
  root.setProperty('--theme-text', theme.text);
  root.setProperty(
    '--theme-font-heading',
    `'${theme.headingFont}', 'Bebas Neue', Impact, sans-serif`,
  );
  root.setProperty('--theme-font-body', `'${theme.bodyFont}', system-ui, sans-serif`);

  setLink('preconnect', 'https://fonts.gstatic.com', 'gfonts-preconnect');
  setLink('stylesheet', googleFontsHref(theme.headingFont, theme.bodyFont), 'gfonts');

  document.title = meta.siteTitle;
  setMeta('name', 'description', meta.description);
  setMeta('property', 'og:title', meta.siteTitle);
  setMeta('property', 'og:description', meta.description);
  setMeta('property', 'og:image', existingAsset(meta.ogImage));
  setMeta('name', 'theme-color', theme.background);
  setLink('icon', existingAsset(meta.favicon));
}
