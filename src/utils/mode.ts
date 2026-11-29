import { hasWebGL, prefersReducedMotion } from './device';

export const SIMPLE_PATH = '/simple';
/** Link that forces the 3D city even when reduced motion is preferred. */
export const CITY_HREF = '/?3d=1';

export type Mode =
  { kind: '3d' } | { kind: 'simple'; reason: 'route' | 'no-webgl' | 'reduced-motion' };

/** Decide which experience to show. Switching modes is a full page load (frees the GPU). */
export function resolveMode(): Mode {
  const path = window.location.pathname.replace(/\/+$/, '');
  if (path === SIMPLE_PATH) return { kind: 'simple', reason: 'route' };
  if (!hasWebGL()) return { kind: 'simple', reason: 'no-webgl' };
  const forced = new URLSearchParams(window.location.search).get('3d') === '1';
  if (!forced && prefersReducedMotion()) return { kind: 'simple', reason: 'reduced-motion' };
  return { kind: '3d' };
}
