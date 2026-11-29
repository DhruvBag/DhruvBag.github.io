import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, InstancedMesh } from 'three';
import { CuboidCollider, CylinderCollider, RigidBody } from '@react-three/rapier';
import type { District } from '../../data/schema';
import type { Building, Spot } from '../layout';
import { useInstances, type InstanceSpec } from '../instancing';
import { BuildingColliders } from './Buildings';
import { seededRandom } from '../../utils/coords';

/* ---------- Campus: round trees ---------- */

const GREENS = ['#3f7d4f', '#4f8f45', '#2f6b48', '#5a9a52'];

export function Trees({ spots }: { spots: Spot[] }) {
  const trunks = useRef<InstancedMesh>(null);
  const crowns = useRef<InstancedMesh>(null);
  const trunkItems = useMemo<InstanceSpec[]>(
    () =>
      spots.map((s) => ({
        position: [s.x, 1.1 * s.scale, s.z],
        scale: [s.scale, s.scale, s.scale],
      })),
    [spots],
  );
  const crownItems = useMemo<InstanceSpec[]>(
    () =>
      spots.map((s, i) => ({
        position: [s.x, 3.1 * s.scale, s.z],
        rotationY: s.rotationY,
        scale: [s.scale * 1.15, s.scale, s.scale * 1.15],
        color: GREENS[i % GREENS.length],
      })),
    [spots],
  );
  useInstances(trunks, trunkItems);
  useInstances(crowns, crownItems);
  if (spots.length === 0) return null;
  return (
    <>
      <instancedMesh ref={trunks} args={[undefined, undefined, spots.length]} castShadow>
        <cylinderGeometry args={[0.18, 0.26, 2.2, 6]} />
        <meshStandardMaterial color="#6b4f3a" roughness={0.9} />
      </instancedMesh>
      <instancedMesh
        ref={crowns}
        args={[undefined, undefined, spots.length]}
        castShadow
        receiveShadow
      >
        <icosahedronGeometry args={[1.7, 0]} />
        <meshStandardMaterial roughness={0.85} flatShading />
      </instancedMesh>
      <RigidBody type="fixed" colliders={false}>
        {spots.map((s, i) => (
          <CylinderCollider
            key={i}
            args={[1.1 * s.scale, 0.3]}
            position={[s.x, 1.1 * s.scale, s.z]}
          />
        ))}
      </RigidBody>
    </>
  );
}

/* ---------- Docks: container stacks and cranes ---------- */

const CONTAINER_H = 2.6;
const CONTAINER_COLORS = [
  '#c0392b',
  '#2471a3',
  '#d68910',
  '#1e8449',
  '#7d3c98',
  '#5d6d7e',
  '#ca6f1e',
];

/** Turns the district's building footprints into stacks of shipping containers. */
export function Containers({ id, buildings }: { id: string; buildings: Building[] }) {
  const mesh = useRef<InstancedMesh>(null);
  const { items, stacks } = useMemo(() => {
    const rand = seededRandom(`${id}:containers`);
    const out: InstanceSpec[] = [];
    const stacked: Building[] = [];
    for (const b of buildings) {
      const levels = Math.max(1, Math.min(3, Math.round(b.height / CONTAINER_H)));
      const rows = Math.max(1, Math.floor(b.depth / 2.5));
      const rowDepth = b.depth / rows;
      let top = 0;
      for (let lv = 0; lv < levels; lv++) {
        for (let r = 0; r < rows; r++) {
          if (lv > 0 && rand() < 0.25) continue; // ragged tops
          const lz = -b.depth / 2 + rowDepth * (r + 0.5);
          const cos = Math.cos(b.rotationY);
          const sin = Math.sin(b.rotationY);
          out.push({
            position: [b.x + lz * sin, CONTAINER_H * (lv + 0.5), b.z + lz * cos],
            rotationY: b.rotationY + (rand() - 0.5) * 0.04,
            scale: [b.width, CONTAINER_H - 0.06, rowDepth - 0.12],
            color: CONTAINER_COLORS[Math.floor(rand() * CONTAINER_COLORS.length)],
          });
          top = lv + 1;
        }
      }
      stacked.push({ ...b, height: top * CONTAINER_H });
    }
    return { items: out, stacks: stacked };
  }, [buildings, id]);
  useInstances(mesh, items);
  if (items.length === 0) return null;
  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, items.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry />
        <meshStandardMaterial roughness={0.6} metalness={0.15} />
      </instancedMesh>
      <BuildingColliders id={id} buildings={stacks} />
    </>
  );
}

export function Cranes({ spots, color }: { spots: Spot[]; color: string }) {
  const MAST = 22;
  return (
    <>
      {spots.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation-y={s.rotationY}>
          <mesh position-y={MAST / 2} castShadow>
            <boxGeometry args={[1.1, MAST, 1.1]} />
            <meshStandardMaterial color="#f2a33a" roughness={0.6} metalness={0.1} />
          </mesh>
          <mesh position={[5, MAST + 0.6, 0]} castShadow>
            <boxGeometry args={[18, 0.9, 0.9]} />
            <meshStandardMaterial color="#f2a33a" roughness={0.6} metalness={0.1} />
          </mesh>
          <mesh position={[-4, MAST + 0.2, 0]} castShadow>
            <boxGeometry args={[3, 1.6, 1.4]} />
            <meshStandardMaterial color="#3a3a44" roughness={0.7} />
          </mesh>
          <mesh position={[0.9, MAST - 1.2, 0]}>
            <boxGeometry args={[1.6, 1.6, 1.6]} />
            <meshStandardMaterial color="#e8e3d9" roughness={0.5} />
          </mesh>
          <mesh position={[11, MAST - 5, 0]}>
            <boxGeometry args={[0.06, 11, 0.06]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          {/* aviation light + neon tip */}
          <mesh position={[0, MAST + 1.4, 0]}>
            <sphereGeometry args={[0.25, 8, 8]} />
            <meshBasicMaterial color="#ff3030" toneMapped={false} />
          </mesh>
          <mesh position={[13.9, MAST + 0.6, 0]}>
            <boxGeometry args={[0.2, 1, 1]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.55, MAST / 2, 0.55]} position={[0, MAST / 2, 0]} />
          </RigidBody>
        </group>
      ))}
    </>
  );
}

/* ---------- Beach: gym rigs and boardwalk ---------- */

export function GymRigs({ spots }: { spots: Spot[] }) {
  const posts = useRef<InstancedMesh>(null);
  const bars = useRef<InstancedMesh>(null);
  const postItems = useMemo<InstanceSpec[]>(
    () =>
      spots.flatMap((s) =>
        [-1, 1].map((side) => ({
          position: [
            s.x + Math.cos(s.rotationY) * side,
            1.2,
            s.z - Math.sin(s.rotationY) * side,
          ] as [number, number, number],
        })),
      ),
    [spots],
  );
  const barItems = useMemo<InstanceSpec[]>(
    () => spots.map((s) => ({ position: [s.x, 2.3, s.z], rotationY: s.rotationY })),
    [spots],
  );
  useInstances(posts, postItems);
  useInstances(bars, barItems);
  if (spots.length === 0) return null;
  return (
    <>
      <instancedMesh ref={posts} args={[undefined, undefined, postItems.length]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 2.4, 6]} />
        <meshStandardMaterial color="#c8c8d0" metalness={0.35} roughness={0.4} />
      </instancedMesh>
      <instancedMesh ref={bars} args={[undefined, undefined, spots.length]} castShadow>
        <boxGeometry args={[2.1, 0.08, 0.08]} />
        <meshStandardMaterial color="#c8c8d0" metalness={0.35} roughness={0.4} />
      </instancedMesh>
    </>
  );
}

/** Wooden boardwalk along the side of the district facing away from the city centre. */
export function Boardwalk({ district, hub }: { district: District; hub: [number, number] }) {
  const [x, , z] = district.position;
  let dx = x - hub[0];
  let dz = z - hub[1];
  const len = Math.hypot(dx, dz) || 1;
  dx /= len;
  dz /= len;
  const off = district.radius * 0.78;
  const angle = Math.atan2(dx, dz);
  return (
    <mesh position={[x + dx * off, 0.06, z + dz * off]} rotation-y={angle} receiveShadow>
      <boxGeometry args={[district.radius * 1.4, 0.12, 3.6]} />
      <meshStandardMaterial color="#8a6a4a" roughness={0.85} />
    </mesh>
  );
}

/* ---------- Pier: Ferris wheel ---------- */

const WHEEL_R = 7;
const WHEEL_HUB = WHEEL_R + 1.6;
const CABINS = 12;

export function FerrisWheel({ spot, color }: { spot: Spot; color: string }) {
  const wheel = useRef<Group>(null);
  const cabins = useRef<Group>(null);

  useFrame((_, dt) => {
    if (!wheel.current) return;
    wheel.current.rotation.z += dt * 0.12;
    // Keep cabins hanging upright while the wheel turns.
    const a = wheel.current.rotation.z;
    cabins.current?.children.forEach((c, i) => {
      const t = a + (i / CABINS) * Math.PI * 2;
      c.position.set(Math.cos(t) * WHEEL_R, Math.sin(t) * WHEEL_R - 0.7, 0);
    });
  });

  return (
    <group position={[spot.x, 0, spot.z]} rotation-y={spot.rotationY}>
      {[-1.2, 1.2].map((zOff) => (
        <group key={zOff} position-z={zOff}>
          {[-1, 1].map((side) => (
            <mesh
              key={side}
              position={[side * 2.2, WHEEL_HUB / 2, 0]}
              rotation-z={side * -0.25}
              castShadow
            >
              <boxGeometry args={[0.35, WHEEL_HUB + 0.6, 0.35]} />
              <meshStandardMaterial color="#e8e3d9" roughness={0.5} metalness={0.2} />
            </mesh>
          ))}
        </group>
      ))}
      <group ref={wheel} position-y={WHEEL_HUB}>
        {[-0.6, 0.6].map((zOff) => (
          <group key={zOff} position-z={zOff}>
            <mesh>
              <torusGeometry args={[WHEEL_R, 0.12, 8, 48]} />
              <meshStandardMaterial color="#e8e3d9" metalness={0.2} roughness={0.45} />
            </mesh>
            <mesh>
              <torusGeometry args={[WHEEL_R + 0.18, 0.06, 6, 64]} />
              <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
          </group>
        ))}
        {Array.from({ length: CABINS }, (_, i) => (
          <mesh key={i} rotation-z={(i / CABINS) * Math.PI * 2}>
            <boxGeometry args={[WHEEL_R * 2, 0.08, 0.08]} />
            <meshStandardMaterial color="#d0ccc4" metalness={0.2} roughness={0.45} />
          </mesh>
        ))}
        <mesh rotation-x={Math.PI / 2}>
          <cylinderGeometry args={[0.5, 0.5, 2.8, 12]} />
          <meshStandardMaterial color="#3a3a44" />
        </mesh>
      </group>
      <group ref={cabins} position-y={WHEEL_HUB}>
        {Array.from({ length: CABINS }, (_, i) => (
          <mesh key={i} castShadow>
            <boxGeometry args={[0.9, 1.1, 0.9]} />
            <meshStandardMaterial color={i % 2 ? color : '#ffffff'} roughness={0.4} />
          </mesh>
        ))}
      </group>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[2.8, WHEEL_HUB / 2, 1.6]} position={[0, WHEEL_HUB / 2, 0]} />
      </RigidBody>
    </group>
  );
}
