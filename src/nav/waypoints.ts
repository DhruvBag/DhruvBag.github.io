import type { Mission } from '../data/missions';
import type { District } from '../data/schema';
import { useGameStore } from '../store/useGameStore';

export function setMissionWaypoint(m: Mission): void {
  const s = useGameStore.getState();
  s.setWaypoint({
    x: m.position[0],
    z: m.position[2],
    label: m.title,
    color: m.district.themeColor,
  });
  s.pushToast({ title: 'Waypoint set', body: m.title });
}

export function setDistrictWaypoint(d: District): void {
  const s = useGameStore.getState();
  s.setWaypoint({ x: d.position[0], z: d.position[2], label: d.name, color: d.themeColor });
  s.pushToast({ title: 'Waypoint set', body: d.name });
}

export function fastTravelTo(d: District): void {
  useGameStore.getState().fastTravel([d.position[0], 0, d.position[2]]);
}
