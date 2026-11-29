import type { RoadEdge, RoadNode } from '../world/layout';

export type Point = [number, number]; // [x, z]

interface Snap {
  edge: RoadEdge;
  point: Point;
  dist: number;
}

function snapToRoad(p: Point, byId: Map<string, RoadNode>, edges: RoadEdge[]): Snap | null {
  let best: Snap | null = null;
  for (const edge of edges) {
    const a = byId.get(edge.a);
    const b = byId.get(edge.b);
    if (!a || !b) continue;
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    const t =
      lenSq === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a.x) * abx + (p[1] - a.z) * abz) / lenSq));
    const point: Point = [a.x + abx * t, a.z + abz * t];
    const dist = Math.hypot(p[0] - point[0], p[1] - point[1]);
    if (!best || dist < best.dist) best = { edge, point, dist };
  }
  return best;
}

const dist = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Drop consecutive duplicate points (e.g. when the player stands exactly on a road node). */
function dedupe(route: Point[]): Point[] {
  return route.filter((pt, i) => {
    const prev = route[i - 1];
    return !prev || Math.hypot(pt[0] - prev[0], pt[1] - prev[1]) > 0.01;
  });
}

/**
 * GPS route from `from` to `to` along the road graph: walk to the nearest road, A* across
 * road nodes, walk off the road to the target. Falls back to a straight line when there is
 * no road graph or no connection.
 */
export function findRoute(from: Point, to: Point, nodes: RoadNode[], edges: RoadEdge[]): Point[] {
  const straight = [from, to];
  if (nodes.length === 0 || edges.length === 0) return straight;

  const byId = new Map(nodes.map((n) => [n.id, n]));
  const s = snapToRoad(from, byId, edges);
  const g = snapToRoad(to, byId, edges);
  if (!s || !g) return straight;

  // Same road segment: no graph search needed.
  if (s.edge === g.edge) return dedupe([from, s.point, g.point, to]);

  // Graph with two temporary nodes spliced into the snapped edges.
  const pos = new Map<string, Point>(nodes.map((n) => [n.id, [n.x, n.z]]));
  pos.set('__start', s.point);
  pos.set('__goal', g.point);
  const adj = new Map<string, string[]>();
  const link = (a: string, b: string) => {
    adj.set(a, [...(adj.get(a) ?? []), b]);
    adj.set(b, [...(adj.get(b) ?? []), a]);
  };
  for (const e of edges) {
    if (e === s.edge || e === g.edge) continue;
    link(e.a, e.b);
  }
  link('__start', s.edge.a);
  link('__start', s.edge.b);
  link('__goal', g.edge.a);
  link('__goal', g.edge.b);

  // A*
  const goalPos = g.point;
  const gScore = new Map<string, number>([['__start', 0]]);
  const came = new Map<string, string>();
  const open = new Set<string>(['__start']);
  const h = (id: string) => dist(pos.get(id) ?? goalPos, goalPos);

  while (open.size > 0) {
    let current = '';
    let bestF = Infinity;
    for (const id of open) {
      const f = (gScore.get(id) ?? Infinity) + h(id);
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }
    if (current === '__goal') {
      const path: Point[] = [];
      let c: string | undefined = current;
      while (c) {
        const p = pos.get(c);
        if (p) path.unshift(p);
        c = came.get(c);
      }
      return dedupe([from, ...path, to]);
    }
    open.delete(current);
    const cp = pos.get(current);
    if (!cp) continue;
    for (const next of adj.get(current) ?? []) {
      const np = pos.get(next);
      if (!np) continue;
      const tentative = (gScore.get(current) ?? Infinity) + dist(cp, np);
      if (tentative < (gScore.get(next) ?? Infinity)) {
        came.set(next, current);
        gScore.set(next, tentative);
        open.add(next);
      }
    }
  }
  return straight;
}

/** Total length of a polyline. */
export function routeLength(route: Point[]): number {
  let total = 0;
  for (let i = 1; i < route.length; i++) {
    const a = route[i - 1];
    const b = route[i];
    if (a && b) total += dist(a, b);
  }
  return total;
}
