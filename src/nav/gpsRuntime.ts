import type { Point } from './pathfinding';

/** Latest GPS route, read by the minimap / full map render loops (no React re-renders). */
export const gpsRuntime = {
  route: [] as Point[],
};
