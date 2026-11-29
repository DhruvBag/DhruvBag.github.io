import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { MissionMarker } from './MissionMarker';

/** One marker per mission derived from portfolio.json — no per-item code. */
export function Missions() {
  const missions = getMissions(usePortfolio());
  const completed = useGameStore((s) => s.completedMissions);
  const nearbyId = useGameStore((s) => (s.nearby?.kind === 'mission' ? s.nearby.id : null));

  return (
    <group name="missions">
      {missions.map((m) => (
        <MissionMarker
          key={m.id}
          mission={m}
          completed={completed.includes(m.id)}
          inRange={nearbyId === m.id}
        />
      ))}
    </group>
  );
}
