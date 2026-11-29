/**
 * Base-path helpers. The site can be served from `/` (e.g. https://user.github.io/) or a
 * sub-path (e.g. https://user.github.io/portfolio/); Vite exposes the configured base as
 * import.meta.env.BASE_URL (always ending in "/"). Every local URL goes through here.
 */

const EXTERNAL = /^(https?:|mailto:|tel:|data:|blob:|#)/;

/** Site-relative asset path → URL under the base. External URLs pass through unchanged. */
export const asset = (path: string): string => {
  if (!path) return path;
  if (EXTERNAL.test(path)) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;
};

/** Same as `asset` for optional values. */
export const assetOpt = (path: string | undefined): string | undefined =>
  path === undefined ? undefined : asset(path);

/** In-app route (e.g. "simple", "?3d=1") → href under the base. */
export const appPath = (route: string): string =>
  `${import.meta.env.BASE_URL}${route.replace(/^\//, '')}`;

/** Location pathname → route without the base, always starting with "/" (e.g. "/simple"). */
export const stripBase = (pathname: string): string => {
  const base = import.meta.env.BASE_URL;
  const rest = pathname.startsWith(base)
    ? pathname.slice(base.length)
    : pathname.replace(/^\//, '');
  return `/${rest}`;
};
