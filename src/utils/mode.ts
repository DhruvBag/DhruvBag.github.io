import { hasWebGL, prefersReducedMotion } from './device';
import { appPath, stripBase } from './asset';

/** Recruiter Mode route, relative to the site's base path. */
const SIMPLE_ROUTE = '/simple';
/** Href to Recruiter Mode (includes the base path). */
export const SIMPLE_PATH = appPath(SIMPLE_ROUTE);
/** Link that forces the 3D city even when reduced motion is preferred. */
export const CITY_HREF = appPath('?3d=1');

export type Mode =
  { kind: '3d' } | { kind: 'simple'; reason: 'route' | 'no-webgl' | 'reduced-motion' };

/** Decide which experience to show. Switching modes is a full page load (frees the GPU). */
export function resolveMode(): Mode {
  const route = stripBase(window.location.pathname).replace(/\/+$/, '');
  if (route === SIMPLE_ROUTE) return { kind: 'simple', reason: 'route' };
  if (!hasWebGL()) return { kind: 'simple', reason: 'no-webgl' };
  const forced = new URLSearchParams(window.location.search).get('3d') === '1';
  if (!forced && prefersReducedMotion()) return { kind: 'simple', reason: 'reduced-motion' };
  return { kind: '3d' };
}
