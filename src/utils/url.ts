/** Allow only web, mail, phone and site-relative links from JSON (blocks `javascript:` etc.). */
export function safeUrl(url: string): string | null {
  const u = url.trim();
  if (u.startsWith('/') && !u.startsWith('//')) return u;
  return /^(https?:|mailto:|tel:)/i.test(u) ? u : null;
}

export function isExternal(url: string): boolean {
  return /^https?:/i.test(url);
}
