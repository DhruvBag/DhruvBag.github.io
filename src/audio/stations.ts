import { assetExists } from '../data/assets';
import type { Portfolio } from '../data/schema';

export interface Station {
  id: string;
  name: string;
  tracks: string[];
}

/** Stations from portfolio.json that have at least one track file present. */
export function playableStations(radio: Portfolio['radio']): Station[] {
  return radio
    .map((r) => ({ id: r.id, name: r.name, tracks: r.tracks.filter((t) => assetExists(t)) }))
    .filter((r) => r.tracks.length > 0);
}

/** Next/previous station index, cycling through "off" (-1). */
export function cycleStation(current: number, count: number, dir: 1 | -1): number {
  const slots = count + 1; // + off
  return ((current + 1 + dir + slots) % slots) - 1;
}
