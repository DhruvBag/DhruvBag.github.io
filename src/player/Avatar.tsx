import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations } from '@react-three/drei';
import type { Group } from 'three';
import { useGltf } from '../utils/useGltf';
import { disposeCharacter, prepareCharacter } from './modelUtils';
import { assetExists } from '../data/assets';
import { playerRuntime } from '../store/useGameStore';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { CROSSFADE_SECONDS, matchClips, pickState, type AnimState } from './animations';

const TARGET_HEIGHT = 1.75;

interface Props {
  url: string | undefined;
  color: string;
  accent: string;
  walkSpeed: number;
  runSpeed: number;
  radius: number;
  halfHeight: number;
}

/** Placeholder avatar: capsule with a procedural walk bob and a visor showing facing. */
function CapsuleAvatar({
  color,
  accent,
  walkSpeed,
  runSpeed,
  radius,
  halfHeight,
}: Omit<Props, 'url'>) {
  const bobber = useRef<Group>(null);
  const phase = useRef(0);
  const center = halfHeight + radius;

  useFrame((_, dt) => {
    const b = bobber.current;
    if (!b) return;
    const speed = playerRuntime.speed;
    const moving = Math.min(1, speed / walkSpeed);
    phase.current += dt * (4 + speed * 1.6);
    b.position.y = Math.abs(Math.sin(phase.current)) * 0.09 * moving;
    b.rotation.x = -0.12 * Math.min(1, speed / runSpeed);
    b.rotation.z = Math.sin(phase.current) * 0.04 * moving;
  });

  return (
    <group ref={bobber}>
      <mesh position={[0, center, 0]} castShadow>
        <capsuleGeometry args={[radius, halfHeight * 2, 6, 16]} />
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.42, -radius + 0.02]} castShadow>
        <boxGeometry args={[0.42, 0.12, 0.12]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={1.5} />
      </mesh>
    </group>
  );
}

/** A rigged GLB (Mixamo-compatible): scaled to ~1.75 m, idle/walk/run/jump crossfaded by speed. */
function GltfAvatar({
  url,
  runSpeed,
  walkSpeed,
}: {
  url: string;
  runSpeed: number;
  walkSpeed: number;
}) {
  const gltf = useGltf(url);
  const group = useRef<Group>(null);
  const model = useMemo(() => prepareCharacter(gltf.scene, TARGET_HEIGHT), [gltf.scene]);
  useEffect(() => () => disposeCharacter(model), [model]);

  const { actions } = useAnimations(gltf.animations, group);
  const clips = useMemo(() => matchClips(gltf.animations), [gltf.animations]);
  const current = useRef<AnimState | null>(null);

  useEffect(() => {
    const idle = clips.idle ? actions[clips.idle] : undefined;
    idle?.reset().play();
    current.current = 'idle';
  }, [actions, clips]);

  useFrame(() => {
    const next = pickState(playerRuntime.speed, playerRuntime.grounded, (walkSpeed + runSpeed) / 2);
    const name = clips[next];
    const action = name ? actions[name] : undefined;
    if (action && next !== current.current) {
      const prevName = current.current ? clips[current.current] : undefined;
      const prev = prevName ? actions[prevName] : undefined;
      action.reset().fadeIn(CROSSFADE_SECONDS).play();
      if (prev && prev !== action) prev.fadeOut(CROSSFADE_SECONDS);
      current.current = next;
    }
    // Match stride to speed so feet don't skate.
    if (action && (next === 'walk' || next === 'run')) {
      const ref = next === 'run' ? runSpeed : walkSpeed;
      action.timeScale = Math.max(0.6, Math.min(1.6, playerRuntime.speed / ref));
    }
  });

  return (
    <group ref={group}>
      <primitive object={model} />
    </group>
  );
}

/**
 * The player's visual. Uses profile.avatarModel when that file exists, otherwise (or if it
 * fails to load) the capsule placeholder.
 */
export function Avatar(props: Props) {
  const capsule = <CapsuleAvatar {...props} />;
  if (!assetExists(props.url)) return capsule;
  return (
    <ErrorBoundary name="Avatar" fallback={capsule}>
      <Suspense fallback={capsule}>
        <GltfAvatar url={props.url} runSpeed={props.runSpeed} walkSpeed={props.walkSpeed} />
      </Suspense>
    </ErrorBoundary>
  );
}
