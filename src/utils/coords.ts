import type { District, Vec3 } from '../data/schema';

export interface MarkerRef {
  district: string;
  offset: Vec3;
}

/** World position of a mission marker: its district's position plus the marker offset. */
export function markerWorldPosition(
  marker: MarkerRef,
  districts: readonly District[],
): Vec3 | null {
  const d = districts.find((x) => x.id === marker.district);
  if (!d) return null;
  return [
    d.position[0] + marker.offset[0],
    d.position[1] + marker.offset[1],
    d.position[2] + marker.offset[2],
  ];
}

/** Horizontal (XZ) distance — height is ignored for district / marker range checks. */
export function distanceXZ(a: Vec3, b: Vec3): number {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}

/** District whose circle contains the point; nearest centre wins where circles overlap. */
export function districtAt(pos: Vec3, districts: readonly District[]): District | null {
  let best: District | null = null;
  let bestDist = Infinity;
  for (const d of districts) {
    const dist = distanceXZ(pos, d.position);
    if (dist <= d.radius && dist < bestDist) {
      best = d;
      bestDist = dist;
    }
  }
  return best;
}

/** Distance from point P to segment AB, in the XZ plane. Points are [x, z]. */
export function pointSegmentDistance(
  p: readonly [number, number],
  a: readonly [number, number],
  b: readonly [number, number],
): number {
  const abx = b[0] - a[0];
  const abz = b[1] - a[1];
  const lenSq = abx * abx + abz * abz;
  const t =
    lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * abx + (p[1] - a[1]) * abz) / lenSq));
  return Math.hypot(p[0] - (a[0] + abx * t), p[1] - (a[1] + abz * t));
}

/** Deterministic PRNG so procedural layouts are stable across reloads. */
export function seededRandom(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) {
    h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Forward unit vector (XZ) for a yaw angle. yaw = 0 faces -Z. */
export function forwardFromYaw(yaw: number): [number, number] {
  return [-Math.sin(yaw), -Math.cos(yaw)];
}

/** Shortest signed difference between two angles, in (-PI, PI]. */
export function angleDelta(from: number, to: number): number {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Frame-rate independent exponential smoothing factor. */
export function damp(lambda: number, dt: number): number {
  return 1 - Math.exp(-lambda * dt);
}
