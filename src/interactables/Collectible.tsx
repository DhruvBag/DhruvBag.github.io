import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, type Group } from 'three';
import type { Collectible as CollectibleData } from '../data/schema';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { seededRandom } from '../utils/coords';

/** Spinning, bobbing glowing gem with a soft ground halo. Picked up by walking into it. */
function Collectible({ item, color }: { item: CollectibleData; color: string }) {
  const gem = useRef<Group>(null);
  const phase = useRef(seededRandom(item.id)() * Math.PI * 2);

  useFrame(({ clock }) => {
    const g = gem.current;
    if (!g) return;
    const t = clock.elapsedTime + phase.current;
    g.rotation.y = t * 1.6;
    g.position.y = item.position[1] + Math.sin(t * 2) * 0.18;
  });

  return (
    <group position={[item.position[0], 0, item.position[2]]} name={`collectible-${item.id}`}>
      <group ref={gem}>
        <mesh castShadow>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color={color}
            emissive={color}
            emissiveIntensity={2.2}
            roughness={0.2}
          />
        </mesh>
        <mesh scale={1.6}>
          <octahedronGeometry args={[0.38, 0]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.18}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </group>
      <mesh rotation-x={-Math.PI / 2} position-y={0.05}>
        <circleGeometry args={[0.9, 24]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={0.25}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

/** Collectibles from portfolio.json that haven't been picked up yet. */
export function Collectibles() {
  const { collectibles, theme } = usePortfolio();
  const collected = useGameStore((s) => s.collected);
  return (
    <group name="collectibles">
      {collectibles
        .filter((c) => !collected.includes(c.id))
        .map((c) => (
          <Collectible key={c.id} item={c} color={theme.accent} />
        ))}
    </group>
  );
}
