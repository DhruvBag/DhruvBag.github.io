import { useEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import {
  playerRuntime,
  selectInputLocked,
  useGameStore,
  type Interactable,
} from '../store/useGameStore';
import { districtAt, distanceXZ } from '../utils/coords';
import { onKeyPress } from '../utils/input';
import { audio } from '../audio/AudioManager';
import { INTERACT_RANGE, NPC_RANGE, PICKUP_RANGE, VEHICLE_RANGE } from './constants';
import { vehicleRuntime } from '../vehicles/vehicleRuntime';

/**
 * Per-frame world queries that drive the HUD: the nearest interactable (mission marker,
 * NPC or car), the current district, and collectible pickups. Writes to the store only when the
 * answer changes. Distance checks beat physics sensors here: a few dozen points, no
 * collider bookkeeping.
 */
export function InteractionSystem() {
  const data = usePortfolio();
  const missions = getMissions(data);

  useFrame(() => {
    const pos = playerRuntime.position;
    const store = useGameStore.getState();

    let best: Interactable | null = null;
    let bestScore = Infinity;
    const driving = store.drivingVehicleId !== null;
    // In a car you can't start missions or chat — only get out (E).
    for (const m of driving ? [] : missions) {
      const d = distanceXZ(pos, m.position);
      if (d <= INTERACT_RANGE && d / INTERACT_RANGE < bestScore) {
        best = { kind: 'mission', id: m.id, label: m.title };
        bestScore = d / INTERACT_RANGE;
      }
    }
    for (const n of driving ? [] : data.npcs) {
      if (n.dialogue.length === 0) continue;
      const d = distanceXZ(pos, n.position);
      if (d <= NPC_RANGE && d / NPC_RANGE < bestScore) {
        best = { kind: 'npc', id: n.id, label: n.name };
        bestScore = d / NPC_RANGE;
      }
    }
    for (const v of driving ? [] : data.vehicles) {
      const vp = vehicleRuntime.positions.get(v.id);
      if (!vp) continue;
      const d = Math.hypot(vp.x - pos[0], vp.z - pos[2]);
      if (d <= VEHICLE_RANGE && d / VEHICLE_RANGE < bestScore) {
        best = { kind: 'vehicle', id: v.id, label: 'car' };
        bestScore = d / VEHICLE_RANGE;
      }
    }
    store.setNearby(best);
    store.setCurrentDistrict(districtAt(pos, data.districts)?.id ?? null);

    // Collectibles are picked up just by walking into them.
    if (!store.entered) return;
    for (const c of data.collectibles) {
      if (store.collected.includes(c.id)) continue;
      if (distanceXZ(pos, c.position) > PICKUP_RANGE) continue;
      if (store.collect(c.id)) {
        audio.play('pickup');
        store.pushToast({ title: c.name, body: c.description || undefined });
      }
    }
  });

  useEffect(() => {
    const interact = () => {
      const s = useGameStore.getState();
      // E also advances an open conversation.
      if (s.dialogue) {
        const npc = data.npcs.find((n) => n.id === s.dialogue?.npcId);
        s.advanceDialogue(npc?.dialogue.length ?? 0);
        return;
      }
      if (s.drivingVehicleId) {
        if (!selectInputLocked(s)) vehicleRuntime.exitRequested = true;
        return;
      }
      if (selectInputLocked(s) || !s.nearby) return;
      if (s.nearby.kind === 'mission') s.openMission(s.nearby.id);
      else if (s.nearby.kind === 'npc') s.openDialogue(s.nearby.id);
      else s.enterVehicle(s.nearby.id);
    };
    return onKeyPress('KeyE', interact);
  }, [data.npcs]);

  return null;
}
