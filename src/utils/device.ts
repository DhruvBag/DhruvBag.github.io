import type { Quality } from '../data/schema';

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  return coarse || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
}

export function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

/** Resolve "auto" to a concrete preset for this device. */
export function resolveQuality(q: Quality): Exclude<Quality, 'auto'> {
  if (q !== 'auto') return q;
  return isMobileDevice() ? 'low' : 'high';
}

export const QUALITY_DPR: Record<Exclude<Quality, 'auto'>, [number, number]> = {
  low: [1, 1],
  medium: [1, 1.5],
  high: [1, 2],
};
