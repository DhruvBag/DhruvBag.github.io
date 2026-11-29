import { useEffect, useMemo, useRef } from 'react';
import { type InstancedMesh, MeshStandardMaterial } from 'three';
import { useFrame } from '@react-three/fiber';
import { DistanceCull } from '../DistanceCull';

/** Beyond this camera distance buildings drop the window shader. */
const FAR_LOD = 140;
/** Beyond this camera distance neon signs are hidden. */
export const DECOR_CULL = 120;
import { CuboidCollider, RigidBody } from '@react-three/rapier';
import type { Building } from '../layout';
import { createBuildingMaterial } from '../materials/buildingMaterial';
import { rotateXZ, useInstances, type InstanceSpec } from '../instancing';
import { seededRandom } from '../../utils/coords';

interface Props {
  id: string;
  buildings: Building[];
  /** Share of windows lit at night (0–1). */
  windowDensity: number;
  /** Neon accent colours for signs and roof crowns. */
  neon: string[];
  /** Chance per building of a vertical neon sign. */
  signChance: number;
  /** Add a glowing band around the roof of tall buildings. */
  crowns?: boolean;
}

/** Instanced box buildings with lit windows, neon signs, roof crowns and colliders. */
export function Buildings({
  id,
  buildings,
  windowDensity,
  neon,
  signChance,
  crowns = false,
}: Props) {
  const bodies = useRef<InstancedMesh>(null);
  const signs = useRef<InstancedMesh>(null);
  const material = useMemo(() => createBuildingMaterial(windowDensity), [windowDensity]);
  // Far LOD: plain material, no per-pixel window maths.
  const farMaterial = useMemo(() => new MeshStandardMaterial({ roughness: 0.8 }), []);
  useEffect(
    () => () => {
      material.dispose();
      farMaterial.dispose();
    },
    [material, farMaterial],
  );
  const center = useMemo(() => {
    const n = Math.max(1, buildings.length);
    return {
      x: buildings.reduce((a, b) => a + b.x, 0) / n,
      z: buildings.reduce((a, b) => a + b.z, 0) / n,
    };
  }, [buildings]);

  useFrame(({ camera }) => {
    const mesh = bodies.current;
    if (!mesh) return;
    const far = Math.hypot(camera.position.x - center.x, camera.position.z - center.z) > FAR_LOD;
    const want = far ? farMaterial : material;
    if (mesh.material !== want) mesh.material = want;
  });

  const bodyItems = useMemo<InstanceSpec[]>(
    () =>
      buildings.map((b) => ({
        position: [b.x, b.height / 2, b.z],
        rotationY: b.rotationY,
        scale: [b.width, b.height, b.depth],
        color: b.color,
      })),
    [buildings],
  );

  const signItems = useMemo<InstanceSpec[]>(() => {
    const rand = seededRandom(`${id}:neon`);
    const out: InstanceSpec[] = [];
    buildings.forEach((b) => {
      const color = neon[Math.floor(rand() * neon.length)] ?? '#ff4fa3';
      if (rand() < signChance && b.height > 5) {
        // Vertical sign on one of the four faces.
        const face = Math.floor(rand() * 4);
        const along = face % 2 === 0;
        const off = (along ? b.width : b.depth) / 2 + 0.12;
        const [lx, lz] =
          face === 0 ? [off, 0] : face === 1 ? [0, off] : face === 2 ? [-off, 0] : [0, -off];
        const [ox, oz] = rotateXZ(lx, lz, b.rotationY);
        const h = Math.min(b.height * 0.45, 8);
        out.push({
          position: [b.x + ox, b.height * 0.55, b.z + oz],
          rotationY: b.rotationY + (along ? 0 : Math.PI / 2),
          scale: [0.18, h, 0.9],
          color,
          intensity: 3.2,
        });
      }
      if (crowns && b.height > 16) {
        out.push({
          position: [b.x, b.height + 0.15, b.z],
          rotationY: b.rotationY,
          scale: [b.width + 0.25, 0.3, b.depth + 0.25],
          color,
          intensity: 2.6,
        });
      }
    });
    return out;
  }, [buildings, id, neon, signChance, crowns]);

  useInstances(bodies, bodyItems);
  useInstances(signs, signItems);

  if (buildings.length === 0) return null;
  return (
    <>
      <instancedMesh
        ref={bodies}
        args={[undefined, material, buildings.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry />
      </instancedMesh>
      {signItems.length > 0 && (
        <DistanceCull x={center.x} z={center.z} distance={DECOR_CULL}>
          <instancedMesh ref={signs} args={[undefined, undefined, signItems.length]}>
            <boxGeometry />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
        </DistanceCull>
      )}
      <BuildingColliders id={id} buildings={buildings} />
    </>
  );
}

export function BuildingColliders({ id, buildings }: { id: string; buildings: Building[] }) {
  return (
    <RigidBody type="fixed" colliders={false} name={`buildings-${id}`}>
      {buildings.map((b, i) => (
        <CuboidCollider
          key={i}
          args={[b.width / 2, b.height / 2, b.depth / 2]}
          position={[b.x, b.height / 2, b.z]}
          rotation={[0, b.rotationY, 0]}
        />
      ))}
    </RigidBody>
  );
}
