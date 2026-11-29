import type { District, Portfolio, Section } from '../data/schema';
import { pointSegmentDistance, seededRandom } from '../utils/coords';
import { getMissions } from '../data/missions';

/**
 * Pure, deterministic city layout derived from portfolio.json.
 * Used by the 3D world now and by the minimap / full map / GPS pathfinding later,
 * so every view agrees on where roads and buildings are.
 */

export interface RoadNode {
  id: string;
  x: number;
  z: number;
}

export interface RoadEdge {
  a: string;
  b: string;
}

export interface Building {
  x: number;
  z: number;
  width: number;
  depth: number;
  height: number;
  rotationY: number;
  color: string;
}

/** A placed prop: position, facing and a size multiplier. */
export interface Spot {
  x: number;
  z: number;
  rotationY: number;
  scale: number;
}

export interface ParkedCar extends Spot {
  color: string;
}

export interface CityLayout {
  nodes: RoadNode[];
  edges: RoadEdge[];
  roadWidth: number;
  buildings: Record<string, Building[]>;
  /** Free spots inside each district for its themed decor (trees, cranes, wheel…). */
  spots: Record<string, Spot[]>;
  lamps: Spot[];
  palms: Spot[];
  cars: ParkedCar[];
  /** One roadside billboard per project with `billboard: true` (panel faces the road). */
  billboards: Spot[];
  halfSize: number;
}

export const BILLBOARD_WIDTH = 9;
export const BILLBOARD_HEIGHT = 5;
export const BILLBOARD_ELEVATION = 4.5;
const MAX_BILLBOARDS = 8;

/** How many decor spots each section wants, and how much room each needs. */
const DECOR: Record<Section, { count: number; radius: number }> = {
  education: { count: 16, radius: 2.2 },
  experience: { count: 0, radius: 0 },
  projects: { count: 3, radius: 5 },
  skills: { count: 14, radius: 1.8 },
  contact: { count: 1, radius: 4 },
};

const CAR_COLORS = ['#e8e3d9', '#1d1d24', '#b3122e', '#2a6fdb', '#f0b429', '#3b9c7a', '#8a8f99'];

export const ROAD_WIDTH = 8;
export const HUB_ID = '__hub';

const HEIGHT_RANGE: Record<Section, [number, number]> = {
  education: [5, 11],
  experience: [14, 34],
  projects: [4, 9],
  skills: [3, 6],
  contact: [3, 7],
};

/** Road graph: a central plaza at the spawn point with a spoke to every district, plus a
 *  minimum spanning tree between districts so the city has loops instead of a pure star. */
function buildRoads(data: Portfolio): { nodes: RoadNode[]; edges: RoadEdge[] } {
  const [sx, , sz] = data.world.spawnPoint;
  const nodes: RoadNode[] = [
    { id: HUB_ID, x: sx, z: sz },
    ...data.districts.map((d) => ({ id: d.id, x: d.position[0], z: d.position[2] })),
  ];
  const edges: RoadEdge[] = data.districts.map((d) => ({ a: HUB_ID, b: d.id }));

  // Prim's MST over districts.
  const ds = data.districts;
  const first = ds[0];
  if (first && ds.length > 1) {
    const inTree = new Set<string>([first.id]);
    while (inTree.size < ds.length) {
      let best: { a: District; b: District; dist: number } | null = null;
      for (const a of ds) {
        if (!inTree.has(a.id)) continue;
        for (const b of ds) {
          if (inTree.has(b.id)) continue;
          const dist = Math.hypot(a.position[0] - b.position[0], a.position[2] - b.position[2]);
          if (!best || dist < best.dist) best = { a, b, dist };
        }
      }
      if (!best) break;
      inTree.add(best.b.id);
      edges.push({ a: best.a.id, b: best.b.id });
    }
  }
  return { nodes, edges };
}

function nearRoad(x: number, z: number, nodes: RoadNode[], edges: RoadEdge[], clearance: number) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  return edges.some((e) => {
    const a = byId.get(e.a);
    const b = byId.get(e.b);
    if (!a || !b) return false;
    return pointSegmentDistance([x, z], [a.x, a.z], [b.x, b.z]) < clearance;
  });
}

/** Points where buildings must not spawn: markers, NPCs, pickups, vehicles, spawn. */
function keepClearPoints(data: Portfolio): Array<{ x: number; z: number; r: number }> {
  const pts: Array<{ x: number; z: number; r: number }> = [];
  const [sx, , sz] = data.world.spawnPoint;
  pts.push({ x: sx, z: sz, r: 8 });
  for (const m of getMissions(data)) pts.push({ x: m.position[0], z: m.position[2], r: 7 });
  for (const n of data.npcs) pts.push({ x: n.position[0], z: n.position[2], r: 4 });
  for (const c of data.collectibles) pts.push({ x: c.position[0], z: c.position[2], r: 3 });
  for (const v of data.vehicles) pts.push({ x: v.spawn[0], z: v.spawn[2], r: 5 });
  return pts;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(
    hex.length === 4 ? hex.replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3').slice(1) : hex.slice(1),
    16,
  );
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const mix = (c: number) => Math.round(c * (1 - amount) + 40 * amount);
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function buildDistrict(
  d: District,
  roads: { nodes: RoadNode[]; edges: RoadEdge[] },
  clear: Array<{ x: number; z: number; r: number }>,
  halfSize: number,
): Building[] {
  const rand = seededRandom(d.id);
  const [minH, maxH] = HEIGHT_RANGE[d.section];
  const out: Building[] = [];
  const step = 9;
  const inner = d.radius * 0.3;

  for (let gx = -d.radius; gx <= d.radius; gx += step) {
    for (let gz = -d.radius; gz <= d.radius; gz += step) {
      const jx = gx + (rand() - 0.5) * 3;
      const jz = gz + (rand() - 0.5) * 3;
      const r = Math.hypot(jx, jz);
      if (r < inner || r > d.radius - 3) continue;
      if (rand() < 0.2) continue; // gaps make it read as a city, not a grid

      const x = d.position[0] + jx;
      const z = d.position[2] + jz;
      const width = 4 + rand() * 3.5;
      const depth = 4 + rand() * 3.5;
      const footprint = Math.max(width, depth) / 2;

      if (Math.abs(x) > halfSize - footprint - 2 || Math.abs(z) > halfSize - footprint - 2)
        continue;
      if (nearRoad(x, z, roads.nodes, roads.edges, ROAD_WIDTH / 2 + footprint + 1.5)) continue;
      if (clear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + footprint)) continue;

      // Taller buildings towards the district centre.
      const centreBias = 1 - r / d.radius;
      const height = minH + (maxH - minH) * Math.min(1, rand() * 0.6 + centreBias * 0.7);

      out.push({
        x,
        z,
        width,
        depth,
        height,
        rotationY: Math.round(rand() * 3) * (Math.PI / 2) + (rand() - 0.5) * 0.15,
        color: shade(d.themeColor, 0.55 + rand() * 0.25),
      });
    }
  }
  return out;
}

interface Occupied {
  x: number;
  z: number;
  r: number;
}

function isFree(x: number, z: number, r: number, occupied: Occupied[], halfSize: number): boolean {
  if (Math.abs(x) > halfSize - r - 1 || Math.abs(z) > halfSize - r - 1) return false;
  return !occupied.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + r);
}

function districtSpots(
  d: District,
  roads: { nodes: RoadNode[]; edges: RoadEdge[] },
  occupied: Occupied[],
  halfSize: number,
): Spot[] {
  const { count, radius } = DECOR[d.section];
  const rand = seededRandom(`${d.id}:decor`);
  const out: Spot[] = [];
  for (let tries = 0; out.length < count && tries < count * 40; tries++) {
    const a = rand() * Math.PI * 2;
    // Decor may sit right up to the district edge; it only has to clear roads and buildings.
    const r = Math.sqrt(rand()) * (d.radius - 1.5);
    const x = d.position[0] + Math.cos(a) * r;
    const z = d.position[2] + Math.sin(a) * r;
    if (nearRoad(x, z, roads.nodes, roads.edges, ROAD_WIDTH / 2 + radius + 0.5)) continue;
    if (!isFree(x, z, radius, occupied, halfSize)) continue;
    occupied.push({ x, z, r: radius });
    out.push({ x, z, rotationY: rand() * Math.PI * 2, scale: 0.85 + rand() * 0.35 });
  }
  return out;
}

/** Roadside billboards: alternate sides along the longest roads first, facing the traffic. */
function placeBillboards(
  roads: { nodes: RoadNode[]; edges: RoadEdge[] },
  count: number,
  occupied: Occupied[],
  halfSize: number,
): Spot[] {
  const out: Spot[] = [];
  if (count === 0) return out;
  const byId = new Map(roads.nodes.map((n) => [n.id, n]));
  const edges = roads.edges
    .map((e) => ({ e, a: byId.get(e.a), b: byId.get(e.b) }))
    .filter((x): x is { e: RoadEdge; a: RoadNode; b: RoadNode } => Boolean(x.a && x.b))
    .sort(
      (x, y) => Math.hypot(y.b.x - y.a.x, y.b.z - y.a.z) - Math.hypot(x.b.x - x.a.x, x.b.z - x.a.z),
    );
  const radius = BILLBOARD_WIDTH / 2 + 0.5;
  for (const fraction of [0.4, 0.62, 0.25, 0.78]) {
    for (const { a, b } of edges) {
      if (out.length >= count) return out;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const ux = (b.x - a.x) / len;
      const uz = (b.z - a.z) / len;
      const side = out.length % 2 === 0 ? 1 : -1;
      const nx = -uz * side;
      const nz = ux * side;
      const off = ROAD_WIDTH / 2 + 4;
      const x = a.x + ux * len * fraction + nx * off;
      const z = a.z + uz * len * fraction + nz * off;
      if (nearRoad(x, z, roads.nodes, roads.edges, ROAD_WIDTH / 2 + 1.5)) continue;
      if (!isFree(x, z, radius, occupied, halfSize)) continue;
      occupied.push({ x, z, r: radius });
      // Panel's local +Z faces back toward the road.
      out.push({ x, z, rotationY: Math.atan2(-nx, -nz), scale: 1 });
    }
  }
  return out;
}

/** Street lamps, palms and parked cars along every road edge. */
function roadsideProps(
  roads: { nodes: RoadNode[]; edges: RoadEdge[] },
  data: Portfolio,
  occupied: Occupied[],
  halfSize: number,
) {
  const lamps: Spot[] = [];
  const palms: Spot[] = [];
  const cars: ParkedCar[] = [];
  const byId = new Map(roads.nodes.map((n) => [n.id, n]));
  const rand = seededRandom('roadside');
  const leafy = new Set(
    data.districts.filter((d) => d.section === 'skills' || d.section === 'contact'),
  );

  const offRoad = (x: number, z: number, clearance: number) =>
    !nearRoad(x, z, roads.nodes, roads.edges, clearance);

  for (const e of roads.edges) {
    const a = byId.get(e.a);
    const b = byId.get(e.b);
    if (!a || !b) continue;
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const ux = (b.x - a.x) / len;
    const uz = (b.z - a.z) / len;
    const nx = -uz;
    const nz = ux;
    const margin = 11; // keep junctions and plazas clear

    // Lamps, alternating sides.
    let side = 1;
    for (let t = margin; t < len - margin; t += 16) {
      const off = ROAD_WIDTH / 2 + 0.8;
      const x = a.x + ux * t + nx * off * side;
      const z = a.z + uz * t + nz * off * side;
      if (offRoad(x, z, ROAD_WIDTH / 2 + 0.4) && isFree(x, z, 0.6, occupied, halfSize)) {
        occupied.push({ x, z, r: 0.6 });
        // Arm (local +X) points back toward the road.
        lamps.push({ x, z, rotationY: Math.atan2(nz * side, -nx * side), scale: 1 });
      }
      side = -side;
    }

    // Palms, denser near the beach and pier.
    for (let t = margin + 5; t < len - margin; t += 9) {
      for (const sgn of [1, -1]) {
        const px = a.x + ux * t;
        const pz = a.z + uz * t;
        const inLeafy = [...leafy].some(
          (d) => Math.hypot(d.position[0] - px, d.position[2] - pz) < d.radius + 10,
        );
        if (rand() > (inLeafy ? 0.9 : 0.35)) continue;
        const off = ROAD_WIDTH / 2 + 2.6 + rand() * 1.5;
        const x = px + nx * off * sgn;
        const z = pz + nz * off * sgn;
        if (offRoad(x, z, ROAD_WIDTH / 2 + 1.5) && isFree(x, z, 1.2, occupied, halfSize)) {
          occupied.push({ x, z, r: 1.2 });
          palms.push({ x, z, rotationY: rand() * Math.PI * 2, scale: 0.8 + rand() * 0.45 });
        }
      }
    }

    // Parked cars in the kerb lane.
    for (let t = margin + 3; t < len - margin; t += 7) {
      if (rand() > 0.22) continue;
      const sgn = rand() < 0.5 ? 1 : -1;
      const off = ROAD_WIDTH / 2 - 1.1;
      const x = a.x + ux * t + nx * off * sgn;
      const z = a.z + uz * t + nz * off * sgn;
      // Not overlapping another road (junction areas) or anything else.
      const others = roads.edges.filter((o) => o !== e);
      const onOther = others.some((o) => {
        const oa = byId.get(o.a);
        const ob = byId.get(o.b);
        return (
          oa && ob && pointSegmentDistance([x, z], [oa.x, oa.z], [ob.x, ob.z]) < ROAD_WIDTH / 2 + 2
        );
      });
      if (onOther || !isFree(x, z, 2.4, occupied, halfSize)) continue;
      occupied.push({ x, z, r: 2.4 });
      cars.push({
        x,
        z,
        rotationY: Math.atan2(-uz, ux) + (sgn < 0 ? Math.PI : 0),
        scale: 1,
        color: CAR_COLORS[Math.floor(rand() * CAR_COLORS.length)] ?? '#888888',
      });
    }
  }
  return { lamps, palms, cars };
}

export function buildCityLayout(data: Portfolio): CityLayout {
  const halfSize = data.world.worldSize / 2;
  const roads = buildRoads(data);
  const clear = keepClearPoints(data);
  const buildings: Record<string, Building[]> = {};
  for (const d of data.districts) buildings[d.id] = buildDistrict(d, roads, clear, halfSize);

  const occupied: Occupied[] = [
    ...clear,
    ...Object.values(buildings)
      .flat()
      .map((b) => ({ x: b.x, z: b.z, r: Math.hypot(b.width, b.depth) / 2 + 0.5 })),
  ];
  const spots: Record<string, Spot[]> = {};
  for (const d of data.districts) spots[d.id] = districtSpots(d, roads, occupied, halfSize);
  const billboardCount = Math.min(MAX_BILLBOARDS, data.projects.filter((p) => p.billboard).length);
  const billboards = placeBillboards(roads, billboardCount, occupied, halfSize);
  const props = roadsideProps(roads, data, occupied, halfSize);

  return { ...roads, roadWidth: ROAD_WIDTH, buildings, spots, ...props, billboards, halfSize };
}
