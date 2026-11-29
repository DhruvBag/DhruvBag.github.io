import { CuboidCollider, RigidBody } from '@react-three/rapier';
import { usePortfolio } from '../store/usePortfolioStore';

const WALL_HEIGHT = 20;
const WALL_THICKNESS = 1;

const SHORE = 12; // land beyond the invisible walls, so the edge reads as coast, not a cliff
const BEACH = 6;

/** Island ground with a sandy shoreline, plus invisible walls so the player can't walk off. */
export function Ground() {
  const { world } = usePortfolio();
  const half = world.worldSize / 2;
  const land = world.worldSize + SHORE * 2;

  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[land, land]} />
        <meshStandardMaterial color="#544760" roughness={0.95} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.12} receiveShadow>
        <planeGeometry args={[land + BEACH * 2, land + BEACH * 2]} />
        <meshStandardMaterial color="#cfae84" roughness={1} />
      </mesh>

      <RigidBody type="fixed" colliders={false} name="ground">
        <CuboidCollider args={[half + 5, 0.5, half + 5]} position={[0, -0.5, 0]} />
        <CuboidCollider
          args={[half, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT, -half]}
        />
        <CuboidCollider
          args={[half, WALL_HEIGHT, WALL_THICKNESS]}
          position={[0, WALL_HEIGHT, half]}
        />
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, half]}
          position={[-half, WALL_HEIGHT, 0]}
        />
        <CuboidCollider
          args={[WALL_THICKNESS, WALL_HEIGHT, half]}
          position={[half, WALL_HEIGHT, 0]}
        />
      </RigidBody>
    </>
  );
}
