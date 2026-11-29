import { Suspense, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Box3, Color, type Group, type Mesh, type MeshBasicMaterial, Vector3 } from 'three';
import { useGltf } from '../utils/useGltf';
import {
  CuboidCollider,
  RigidBody,
  type RapierCollider,
  type RapierRigidBody,
} from '@react-three/rapier';
import type { Vehicle } from '../data/schema';
import { assetExists } from '../data/assets';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { playableStations } from '../audio/stations';
import { CAR, useVehicleController } from './useVehicleController';
import { vehicleRuntime } from './vehicleRuntime';

const WHEELS: Array<[number, number]> = [
  [-0.86, -1.38], // front left
  [0.86, -1.38], // front right
  [-0.86, 1.38],
  [0.86, 1.38],
];
const TAIL_ON = new Color('#ff2a2a').multiplyScalar(4);
const TAIL_OFF = new Color('#ff2a2a').multiplyScalar(1.2);

/** Low-poly sports car (faces -Z), neon underglow in the theme colour. */
function ProceduralCar({ id, color, glow }: { id: string; color: string; glow: string }) {
  const tail = useRef<MeshBasicMaterial>(null);
  useFrame(() => {
    const braking = useGameStore.getState().drivingVehicleId === id && vehicleRuntime.braking;
    tail.current?.color.copy(braking ? TAIL_ON : TAIL_OFF);
  });
  return (
    <group>
      <mesh position={[0, 0.62, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.9, 0.55, 4.4]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.25} />
      </mesh>
      <mesh position={[0, 1.12, 0.25]} castShadow>
        <boxGeometry args={[1.62, 0.5, 2.1]} />
        <meshStandardMaterial color="#1b2130" roughness={0.15} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.92, -1.55]} rotation-x={-0.12} castShadow>
        <boxGeometry args={[1.86, 0.08, 1.3]} />
        <meshStandardMaterial color={color} roughness={0.3} metalness={0.25} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={`h${x}`} position={[x, 0.68, -2.21]}>
          <boxGeometry args={[0.42, 0.14, 0.04]} />
          <meshBasicMaterial color={[3, 3, 2.6]} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.72, 2.21]}>
        <boxGeometry args={[1.6, 0.12, 0.04]} />
        <meshBasicMaterial ref={tail} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.06, 0]} rotation-x={-Math.PI / 2}>
        <planeGeometry args={[1.7, 3.8]} />
        <meshBasicMaterial
          color={glow}
          transparent
          opacity={0.32}
          toneMapped={false}
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}

/** A supplied car GLB, scaled to ~4.4 m long and centred on the collider. */
function GltfCar({ url }: { url: string }) {
  const gltf = useGltf(url);
  const model = useMemo(() => {
    const scene = gltf.scene.clone(true);
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) o.castShadow = true;
    });
    scene.updateMatrixWorld(true);
    const box = new Box3().setFromObject(scene, true);
    const size = box.getSize(new Vector3());
    const length = Math.max(size.x, size.z);
    const scale = length > 0 ? 4.4 / length : 1;
    scene.scale.setScalar(scale);
    const center = box.getCenter(new Vector3());
    scene.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
    if (size.x > size.z) scene.rotation.y = Math.PI / 2; // long axis along Z
    return scene;
  }, [gltf.scene]);
  return <primitive object={model} />;
}

export function Car({ vehicle }: { vehicle: Vehicle }) {
  const { theme, radio } = usePortfolio();
  const body = useRef<RapierRigidBody>(null);
  const collider = useRef<RapierCollider>(null);
  const chassis = useRef<Group>(null);
  const wheels = useRef<Array<Group | null>>([]);
  const stationCount = useMemo(() => playableStations(radio).length, [radio]);
  const hasModel = assetExists(vehicle.model);

  useVehicleController({
    id: vehicle.id,
    spawn: vehicle.spawn,
    rotationY: vehicle.rotationY,
    body,
    collider,
    chassis,
    wheels,
    stationCount,
  });

  const [x, y, z] = vehicle.spawn;
  const procedural = <ProceduralCar id={vehicle.id} color={theme.primary} glow={theme.secondary} />;

  return (
    <RigidBody
      ref={body}
      type="kinematicPosition"
      colliders={false}
      position={[x, y + CAR.centerY, z]}
      rotation={[0, vehicle.rotationY, 0]}
      name={`vehicle-${vehicle.id}`}
    >
      <CuboidCollider ref={collider} args={CAR.halfExtents} />
      <group position-y={-CAR.centerY}>
        <group ref={chassis}>
          {hasModel ? (
            <ErrorBoundary name={`Vehicle ${vehicle.id}`} fallback={procedural}>
              <Suspense fallback={procedural}>
                <GltfCar url={vehicle.model as string} />
              </Suspense>
            </ErrorBoundary>
          ) : (
            procedural
          )}
        </group>
        {!hasModel &&
          WHEELS.map(([wx, wz], i) => (
            <group
              key={i}
              position={[wx, CAR.wheelRadius, wz]}
              ref={(g) => {
                // Steer (Y) first, then spin (X) around the steered axle.
                if (g) g.rotation.order = 'YXZ';
                wheels.current[i] = g;
              }}
            >
              <mesh rotation-z={Math.PI / 2} castShadow>
                <cylinderGeometry args={[CAR.wheelRadius, CAR.wheelRadius, 0.28, 16]} />
                <meshStandardMaterial color="#15151b" roughness={0.8} />
              </mesh>
              <mesh rotation-z={Math.PI / 2}>
                <cylinderGeometry args={[0.2, 0.2, 0.3, 8]} />
                <meshStandardMaterial color="#c9ccd4" metalness={0.4} roughness={0.35} />
              </mesh>
            </group>
          ))}
      </group>
    </RigidBody>
  );
}

export function Vehicles() {
  const { vehicles } = usePortfolio();
  return (
    <group name="vehicles">
      {vehicles.map((v) => (
        <Car key={v.id} vehicle={v} />
      ))}
    </group>
  );
}
