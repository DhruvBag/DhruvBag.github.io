import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';
import type { Group } from 'three';
import { useGltf } from '../utils/useGltf';
import { CapsuleCollider, RigidBody } from '@react-three/rapier';
import type { Npc } from '../data/schema';
import { assetExists } from '../data/assets';
import { playerRuntime } from '../store/useGameStore';
import { usePortfolio } from '../store/usePortfolioStore';
import { angleDelta, damp, distanceXZ, seededRandom } from '../utils/coords';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { disposeCharacter, prepareCharacter } from '../player/modelUtils';
import { matchClips } from '../player/animations';

const NPC_HEIGHT = 1.72;
const LOOK_RANGE = 7;
const SHIRTS = ['#3b82f6', '#22c55e', '#eab308', '#f97316', '#a855f7', '#14b8a6', '#ef4444'];
const SKIN = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac'];

/** Low-poly stand-in person with an idle sway, coloured deterministically from the NPC id. */
function PlaceholderPerson({ id }: { id: string }) {
  const body = useRef<Group>(null);
  const { shirt, skin, pants, phase } = useMemo(() => {
    const r = seededRandom(id);
    return {
      shirt: SHIRTS[Math.floor(r() * SHIRTS.length)] ?? '#3b82f6',
      skin: SKIN[Math.floor(r() * SKIN.length)] ?? '#e0ac69',
      pants: r() > 0.5 ? '#1f2937' : '#334155',
      phase: r() * Math.PI * 2,
    };
  }, [id]);

  useFrame(({ clock }) => {
    const b = body.current;
    if (!b) return;
    const t = clock.elapsedTime + phase;
    b.rotation.z = Math.sin(t * 1.3) * 0.03; // weight shift
    b.position.y = Math.sin(t * 2.6) * 0.012; // breathing
  });

  return (
    <group ref={body}>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} castShadow>
          <boxGeometry args={[0.2, 0.84, 0.24]} />
          <meshStandardMaterial color={pants} roughness={0.8} />
        </mesh>
      ))}
      <mesh position={[0, 1.12, 0]} castShadow>
        <boxGeometry args={[0.56, 0.62, 0.3]} />
        <meshStandardMaterial color={shirt} roughness={0.7} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow>
          <boxGeometry args={[0.14, 0.58, 0.16]} />
          <meshStandardMaterial color={shirt} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 1.58, 0]} castShadow>
        <icosahedronGeometry args={[0.19, 1]} />
        <meshStandardMaterial color={skin} roughness={0.6} flatShading />
      </mesh>
    </group>
  );
}

/** A supplied character GLB playing its idle clip. */
function GltfPerson({ url }: { url: string }) {
  const gltf = useGltf(url);
  const group = useRef<Group>(null);
  const model = useMemo(() => prepareCharacter(gltf.scene, NPC_HEIGHT), [gltf.scene]);
  useEffect(() => () => disposeCharacter(model), [model]);
  const { actions } = useAnimations(gltf.animations, group);
  useEffect(() => {
    const idle = matchClips(gltf.animations).idle;
    const action = idle ? actions[idle] : undefined;
    action?.reset().play();
    return () => {
      action?.stop();
    };
  }, [actions, gltf.animations]);
  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}

/** An NPC from portfolio.json: idles in place and turns to face the player when close. */
export function NPC({ npc }: { npc: Npc }) {
  const root = useRef<Group>(null);
  const placeholder = <PlaceholderPerson id={npc.id} />;

  useFrame((_, dt) => {
    const g = root.current;
    if (!g) return;
    const near = distanceXZ(playerRuntime.position, npc.position) < LOOK_RANGE;
    const [px, , pz] = playerRuntime.position;
    // Face the player (local -Z forward), otherwise return to the configured heading.
    const target = near
      ? Math.atan2(-(px - npc.position[0]), -(pz - npc.position[2]))
      : npc.rotationY;
    g.rotation.y += angleDelta(g.rotation.y, target) * damp(4, dt);
  });

  return (
    <group position={npc.position}>
      <group ref={root} rotation-y={npc.rotationY}>
        {assetExists(npc.model) ? (
          <ErrorBoundary name={`NPC ${npc.id}`} fallback={placeholder}>
            <Suspense fallback={placeholder}>
              <GltfPerson url={npc.model} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          placeholder
        )}
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CapsuleCollider args={[0.55, 0.3]} position={[0, 0.85, 0]} />
      </RigidBody>
    </group>
  );
}

export function NPCs() {
  const { npcs } = usePortfolio();
  return (
    <group name="npcs">
      {npcs.map((n) => (
        <NPC key={n.id} npc={n} />
      ))}
    </group>
  );
}
