import { useEffect, useMemo, useRef } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import { AdditiveBlending, Color, DoubleSide, type Group, type Mesh, type Sprite } from 'three';
import type { Mission } from '../data/missions';
import { playerRuntime, selectInputLocked, useGameStore } from '../store/useGameStore';
import { distanceXZ, seededRandom } from '../utils/coords';
import { createIconTexture } from './iconTexture';
import { setMissionWaypoint } from '../nav/waypoints';
import { CLICK_DRAG_TOLERANCE, TAP_RANGE } from './constants';

const BEAM_RADIUS = 1.2;
const BEAM_HEIGHT = 2.4;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uColor;
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;
  void main() {
    float fade = pow(1.0 - vUv.y, 1.6);
    float bands = 0.7 + 0.3 * sin(vUv.y * 18.0 - uTime * 3.0);
    float pulse = 0.85 + 0.15 * sin(uTime * 2.4);
    gl_FragColor = vec4(uColor * 1.8, fade * bands * pulse * uIntensity);
  }
`;

interface Props {
  mission: Mission;
  completed: boolean;
  inRange: boolean;
}

/** Glowing cylinder + floating icon. Tinted with the district colour; dims once completed. */
export function MissionMarker({ mission, completed, inRange }: Props) {
  const color = mission.district.themeColor;
  const icon = completed ? 'check' : mission.district.blipIcon;
  const iconGroup = useRef<Group>(null);
  const ring = useRef<Mesh>(null);
  const beam = useRef<Mesh>(null);
  const sprite = useRef<Sprite>(null);

  const texture = useMemo(() => createIconTexture(icon, color), [icon, color]);
  useEffect(() => () => texture.dispose(), [texture]);

  const uniforms = useMemo(
    () => ({
      uColor: { value: new Color(color) },
      uTime: { value: 0 },
      uIntensity: { value: 1 },
    }),
    [color],
  );

  const phase = useMemo(() => seededRandom(mission.id)() * Math.PI * 2, [mission.id]);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    const target = completed ? 0.35 : inRange ? 1.6 : 1;
    uniforms.uTime.value = t;
    uniforms.uIntensity.value += (target - uniforms.uIntensity.value) * 0.1;

    if (iconGroup.current) {
      iconGroup.current.position.y = BEAM_HEIGHT + 0.9 + Math.sin(t * 1.8) * 0.15;
    }
    if (ring.current) {
      // Uncompleted markers breathe; completed ones sit still.
      const s = completed ? 1 : 1 + Math.sin(t * 2.4) * 0.06 + (inRange ? 0.15 : 0);
      ring.current.scale.setScalar(s);
    }
    if (sprite.current) sprite.current.scale.setScalar(inRange ? 1.3 : 1.05);
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    if (e.delta > CLICK_DRAG_TOLERANCE) return;
    const state = useGameStore.getState();
    if (selectInputLocked(state)) return;
    // Close enough on foot: open it. Far away, or in the car (missions need you on foot,
    // like the E key): route there instead.
    const far = distanceXZ(playerRuntime.position, mission.position) > TAP_RANGE;
    if (far || state.drivingVehicleId !== null) setMissionWaypoint(mission);
    else state.openMission(mission.id);
  };
  const onOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    document.body.style.cursor = 'pointer';
  };
  const onOut = () => {
    document.body.style.cursor = '';
  };
  useEffect(() => () => void (document.body.style.cursor = ''), []);

  return (
    <group position={mission.position} name={`mission-${mission.id}`}>
      <mesh
        ref={beam}
        position-y={BEAM_HEIGHT / 2}
        onClick={onClick}
        onPointerOver={onOver}
        onPointerOut={onOut}
      >
        <cylinderGeometry args={[BEAM_RADIUS, BEAM_RADIUS, BEAM_HEIGHT, 32, 1, true]} />
        <shaderMaterial
          uniforms={uniforms}
          vertexShader={vertexShader}
          fragmentShader={fragmentShader}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.05}>
        <ringGeometry args={[BEAM_RADIUS * 0.85, BEAM_RADIUS * 1.05, 48]} />
        <meshBasicMaterial
          color={color}
          transparent
          opacity={completed ? 0.35 : 0.9}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={iconGroup}>
        <sprite ref={sprite} onClick={onClick} onPointerOver={onOver} onPointerOut={onOut}>
          <spriteMaterial
            map={texture}
            transparent
            depthWrite={false}
            toneMapped={false}
            opacity={completed ? 0.6 : 1}
          />
        </sprite>
      </group>
    </group>
  );
}
