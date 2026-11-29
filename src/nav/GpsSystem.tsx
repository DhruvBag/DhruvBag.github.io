import { useEffect } from 'react';
import { playerRuntime, useGameStore } from '../store/useGameStore';
import { useCityLayout } from '../world/useCityLayout';
import { findRoute } from './pathfinding';
import { gpsRuntime } from './gpsRuntime';

const RECOMPUTE_MS = 300;
const ARRIVE_DISTANCE = 4;

/** Recomputes the route to the active waypoint a few times a second; clears it on arrival. */
export function GpsSystem() {
  const layout = useCityLayout();

  useEffect(() => {
    const tick = () => {
      const { waypoint, setWaypoint, pushToast } = useGameStore.getState();
      if (!waypoint) {
        gpsRuntime.route = [];
        return;
      }
      const [x, , z] = playerRuntime.position;
      if (Math.hypot(waypoint.x - x, waypoint.z - z) < ARRIVE_DISTANCE) {
        gpsRuntime.route = [];
        setWaypoint(null);
        pushToast({ title: 'Destination reached', body: waypoint.label });
        return;
      }
      gpsRuntime.route = findRoute([x, z], [waypoint.x, waypoint.z], layout.nodes, layout.edges);
    };
    tick();
    const unsub = useGameStore.subscribe((s, prev) => {
      if (s.waypoint !== prev.waypoint) tick();
    });
    const i = window.setInterval(tick, RECOMPUTE_MS);
    return () => {
      window.clearInterval(i);
      unsub();
    };
  }, [layout]);

  return null;
}
