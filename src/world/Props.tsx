import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  Color,
  type BufferGeometry,
  type InstancedMesh,
  type MeshBasicMaterial,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import { useCityLayout } from './useCityLayout';
import type { ParkedCar, Spot } from './layout';
import { rotateXZ, useInstances, type InstanceSpec } from './instancing';
import { cityLightUniform } from './timeOfDay';

const PALM_HEIGHT = 6;
const LAMP_HEIGHT = 5.4;

/** Seven drooping fronds merged into one geometry. */
function createFrondGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  for (let i = 0; i < 7; i++) {
    const g = new BoxGeometry(3.2, 0.06, 0.75);
    g.translate(1.6, 0, 0);
    g.rotateZ(-0.38 - (i % 2) * 0.12);
    g.rotateY((i / 7) * Math.PI * 2);
    parts.push(g);
  }
  const merged = mergeGeometries(parts) ?? new BoxGeometry();
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Palm trees: tapered trunk + frond crown. Shared by roadsides and the beach. */
export function Palms({ spots }: { spots: Spot[] }) {
  const trunks = useRef<InstancedMesh>(null);
  const crowns = useRef<InstancedMesh>(null);
  const fronds = useMemo(createFrondGeometry, []);
  useEffect(() => () => fronds.dispose(), [fronds]);

  const trunkItems = useMemo<InstanceSpec[]>(
    () =>
      spots.map((s) => ({
        position: [s.x, (PALM_HEIGHT * s.scale) / 2, s.z],
        rotationY: s.rotationY,
        scale: [s.scale, s.scale, s.scale],
      })),
    [spots],
  );
  const crownItems = useMemo<InstanceSpec[]>(
    () =>
      spots.map((s) => ({
        position: [s.x, PALM_HEIGHT * s.scale, s.z],
        rotationY: s.rotationY,
        scale: [s.scale, s.scale, s.scale],
      })),
    [spots],
  );
  useInstances(trunks, trunkItems);
  useInstances(crowns, crownItems);
  if (spots.length === 0) return null;

  return (
    <>
      <instancedMesh ref={trunks} args={[undefined, undefined, spots.length]} castShadow>
        <cylinderGeometry args={[0.17, 0.3, PALM_HEIGHT, 7]} />
        <meshStandardMaterial color="#7d5f45" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[fronds, undefined, spots.length]} castShadow>
        <meshStandardMaterial color="#2f7d4a" roughness={0.8} />
      </instancedMesh>
    </>
  );
}

function Lamps({ lamps }: { lamps: Spot[] }) {
  const poles = useRef<InstancedMesh>(null);
  const arms = useRef<InstancedMesh>(null);
  const bulbs = useRef<InstancedMesh>(null);
  const bulbMat = useRef<MeshBasicMaterial>(null);
  const warm = useMemo(() => new Color('#ffcf8a'), []);

  const poleItems = useMemo<InstanceSpec[]>(
    () => lamps.map((l) => ({ position: [l.x, LAMP_HEIGHT / 2, l.z] })),
    [lamps],
  );
  const armItems = useMemo<InstanceSpec[]>(
    () =>
      lamps.map((l) => {
        const [ox, oz] = rotateXZ(0.7, 0, l.rotationY);
        return { position: [l.x + ox, LAMP_HEIGHT, l.z + oz], rotationY: l.rotationY };
      }),
    [lamps],
  );
  const bulbItems = useMemo<InstanceSpec[]>(
    () =>
      lamps.map((l) => {
        const [ox, oz] = rotateXZ(1.35, 0, l.rotationY);
        return { position: [l.x + ox, LAMP_HEIGHT - 0.15, l.z + oz], rotationY: l.rotationY };
      }),
    [lamps],
  );
  useInstances(poles, poleItems);
  useInstances(arms, armItems);
  useInstances(bulbs, bulbItems);

  // Bulbs brighten as the city lights come on.
  useFrame(() => {
    bulbMat.current?.color.copy(warm).multiplyScalar(0.5 + cityLightUniform.value * 3);
  });

  if (lamps.length === 0) return null;
  return (
    <>
      <instancedMesh ref={poles} args={[undefined, undefined, lamps.length]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, LAMP_HEIGHT, 6]} />
        <meshStandardMaterial color="#2a2833" metalness={0.3} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={arms} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[1.4, 0.08, 0.08]} />
        <meshStandardMaterial color="#2a2833" metalness={0.3} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={bulbs} args={[undefined, undefined, lamps.length]}>
        <boxGeometry args={[0.5, 0.12, 0.25]} />
        <meshBasicMaterial ref={bulbMat} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

function Cars({ cars }: { cars: ParkedCar[] }) {
  const bodies = useRef<InstancedMesh>(null);
  const cabins = useRef<InstancedMesh>(null);
  const bodyItems = useMemo<InstanceSpec[]>(
    () => cars.map((c) => ({ position: [c.x, 0.65, c.z], rotationY: c.rotationY, color: c.color })),
    [cars],
  );
  const cabinItems = useMemo<InstanceSpec[]>(
    () =>
      cars.map((c) => {
        const [ox, oz] = rotateXZ(-0.25, 0, c.rotationY);
        return { position: [c.x + ox, 1.45, c.z + oz], rotationY: c.rotationY };
      }),
    [cars],
  );
  useInstances(bodies, bodyItems);
  useInstances(cabins, cabinItems);
  if (cars.length === 0) return null;
  return (
    <>
      <instancedMesh
        ref={bodies}
        args={[undefined, undefined, cars.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[4.2, 0.9, 1.9]} />
        <meshStandardMaterial roughness={0.4} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={cabins} args={[undefined, undefined, cars.length]} castShadow>
        <boxGeometry args={[2.2, 0.75, 1.7]} />
        <meshStandardMaterial color="#1c2230" roughness={0.2} metalness={0.3} />
      </instancedMesh>
    </>
  );
}

/** Roadside street furniture from the layout, with simple colliders. */
export function Props() {
  const { lamps, palms, cars } = useCityLayout();
  return (
    <group name="props">
      <Lamps lamps={lamps} />
      <Palms spots={palms} />
      <Cars cars={cars} />
      <RigidBody type="fixed" colliders={false} name="props">
        {lamps.map((l, i) => (
          <CylinderCollider
            key={`l${i}`}
            args={[LAMP_HEIGHT / 2, 0.15]}
            position={[l.x, LAMP_HEIGHT / 2, l.z]}
          />
        ))}
        {palms.map((p, i) => (
          <CylinderCollider
            key={`p${i}`}
            args={[(PALM_HEIGHT * p.scale) / 2, 0.3]}
            position={[p.x, (PALM_HEIGHT * p.scale) / 2, p.z]}
          />
        ))}
        {cars.map((c, i) => (
          <CuboidCollider
            key={`c${i}`}
            args={[2.1, 0.9, 0.95]}
            position={[c.x, 0.9, c.z]}
            rotation={[0, c.rotationY, 0]}
          />
        ))}
      </RigidBody>
    </group>
  );
}
