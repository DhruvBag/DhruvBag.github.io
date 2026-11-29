import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Mesh } from 'three';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';

/** Tall light pillar at the active waypoint, visible across the city. */
export function WaypointBeacon() {
  const waypoint = useGameStore((s) => s.waypoint);
  const { theme } = usePortfolio();
  const pillar = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (pillar.current)
      pillar.current.scale.x = pillar.current.scale.z = 1 + Math.sin(clock.elapsedTime * 3) * 0.12;
  });

  if (!waypoint) return null;
  const color = waypoint.color ?? theme.primary;
  return (
    <group position={[waypoint.x, 0, waypoint.z]}>
      <mesh ref={pillar} position-y={30}>
        <cylinderGeometry args={[0.5, 0.5, 60, 12, 1, true]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.35}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
          fog={false}
        />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={0.06}>
        <ringGeometry args={[1.6, 2.1, 40]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} toneMapped={false} />
      </mesh>
    </group>
  );
}
