import { useEffect, useRef, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useRapier, type RapierCollider } from '@react-three/rapier';
import { Vector3 } from 'three';
import { playerRuntime, selectInputLocked, useGameStore } from '../store/useGameStore';
import { angleDelta, damp } from '../utils/coords';
import { vehicleRuntime } from '../vehicles/vehicleRuntime';
import { readMoveInput } from '../utils/input';

const CAM = {
  height: 1.5, // look-at point above the feet
  distance: 7,
  minDistance: 2.5,
  maxDistance: 13,
  pitch: 0.32,
  minPitch: -0.1,
  maxPitch: 1.15,
  dragSensitivity: 0.005,
  followLambda: 12, // target smoothing
  zoomOutLambda: 4, // easing back out after a collision
  recenterDelay: 2, // seconds without dragging before the camera swings behind the player
  recenterLambda: 1.1,
  collisionMargin: 0.3,
  selfieDistance: 2.4,
  selfiePitch: 0.08,
} as const;

interface Props {
  playerCollider: RefObject<RapierCollider | null>;
}

/**
 * Spring-damped third-person camera. Drag (mouse or touch) to orbit, wheel to zoom.
 * A ray from the player's head to the camera pulls the camera in front of any wall.
 */
export function FollowCamera({ playerCollider }: Props) {
  const camera = useThree((s) => s.camera);
  const dom = useThree((s) => s.gl.domElement);
  const { world, rapier } = useRapier();

  const pitch = useRef<number>(CAM.pitch);
  const zoom = useRef<number>(CAM.distance);
  const currentDist = useRef<number>(CAM.distance);
  const lastDrag = useRef(-Infinity);
  const target = useRef(new Vector3());
  const initialised = useRef(false);
  const tmpDir = useRef(new Vector3());
  const selfie = useRef(0);
  const drive = useRef(0);

  useEffect(() => {
    let dragging: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onDown = (e: PointerEvent) => {
      if (dragging !== null) return;
      dragging = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      dom.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerId !== dragging || selectInputLocked(useGameStore.getState())) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      playerRuntime.cameraYaw -= dx * CAM.dragSensitivity;
      pitch.current = Math.min(
        CAM.maxPitch,
        Math.max(CAM.minPitch, pitch.current + dy * CAM.dragSensitivity),
      );
      lastDrag.current = performance.now() / 1000;
    };
    const onUp = (e: PointerEvent) => {
      if (e.pointerId !== dragging) return;
      dragging = null;
      if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom.current = Math.min(
        CAM.maxDistance,
        Math.max(CAM.minDistance, zoom.current + e.deltaY * 0.01),
      );
    };
    const onContextMenu = (e: Event) => e.preventDefault();

    dom.addEventListener('pointerdown', onDown);
    dom.addEventListener('pointermove', onMove);
    dom.addEventListener('pointerup', onUp);
    dom.addEventListener('pointercancel', onUp);
    dom.addEventListener('wheel', onWheel, { passive: false });
    dom.addEventListener('contextmenu', onContextMenu);
    return () => {
      dom.removeEventListener('pointerdown', onDown);
      dom.removeEventListener('pointermove', onMove);
      dom.removeEventListener('pointerup', onUp);
      dom.removeEventListener('pointercancel', onUp);
      dom.removeEventListener('wheel', onWheel);
      dom.removeEventListener('contextmenu', onContextMenu);
    };
  }, [dom]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20);
    const [px, py, pz] = playerRuntime.position;
    const t = target.current;
    // Chase-cam blend while driving: further back, lower, tighter follow, quick recentre.
    const drivingNow = useGameStore.getState().drivingVehicleId !== null;
    drive.current += ((drivingNow ? 1 : 0) - drive.current) * damp(4, dt);
    const d = drive.current;

    // First frame, or after a teleport: jump straight to the player instead of swooping.
    const far = Math.hypot(px - t.x, pz - t.z) > 20;
    if (!initialised.current || far) {
      t.set(px, py + CAM.height, pz);
      initialised.current = true;
    } else {
      const k = damp(CAM.followLambda + 14 * d, dt);
      t.x += (px - t.x) * k;
      t.y += (py + CAM.height - t.y) * k;
      t.z += (pz - t.z) * k;
    }

    // Swing behind the player after a while without manual orbiting. Not while walking
    // backwards on foot: input is camera-relative, so turning the camera would keep
    // flipping "back" and the player would run in circles.
    const delay = CAM.recenterDelay + (0.5 - CAM.recenterDelay) * d;
    const idle = state.clock.elapsedTime - lastDrag.current > delay;
    const backpedalling = !drivingNow && readMoveInput().y < -0.1;
    if (idle && playerRuntime.speed > 1 && !backpedalling) {
      const lambda = CAM.recenterLambda + (3.5 - CAM.recenterLambda) * d;
      playerRuntime.cameraYaw +=
        angleDelta(playerRuntime.cameraYaw, playerRuntime.yaw) * damp(lambda, dt);
    }

    // Selfie (phone camera app): blend to a close shot in front of the avatar.
    const selfieTarget = useGameStore.getState().selfie ? 1 : 0;
    selfie.current += (selfieTarget - selfie.current) * damp(6, dt);
    const b = selfie.current;
    const selfieYaw = playerRuntime.yaw + Math.PI;
    const yaw = playerRuntime.cameraYaw + angleDelta(playerRuntime.cameraYaw, selfieYaw) * b;
    const basePitch = pitch.current + (0.2 - pitch.current) * d;
    const baseBoom = zoom.current + (Math.max(zoom.current, 8.5) - zoom.current) * d;
    const p = basePitch + (CAM.selfiePitch - basePitch) * b;
    const boom = baseBoom + (CAM.selfieDistance - baseBoom) * b;
    const dir = tmpDir.current.set(
      Math.sin(yaw) * Math.cos(p),
      Math.sin(p),
      Math.cos(yaw) * Math.cos(p),
    );

    // Camera collision: shorten the boom to just in front of whatever is in the way.
    let allowed: number = boom;
    const ray = new rapier.Ray({ x: t.x, y: t.y, z: t.z }, { x: dir.x, y: dir.y, z: dir.z });
    const hit = world.castRay(
      ray,
      boom + CAM.collisionMargin,
      true,
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
      undefined,
      (drivingNow ? vehicleRuntime.collider : playerCollider.current) ?? undefined,
    );
    if (hit) allowed = Math.max(0.6, hit.timeOfImpact - CAM.collisionMargin);

    // Snap in instantly (never clip), ease back out smoothly.
    if (allowed < currentDist.current) currentDist.current = allowed;
    else currentDist.current += (allowed - currentDist.current) * damp(CAM.zoomOutLambda, dt);

    camera.position.set(
      t.x + dir.x * currentDist.current,
      Math.max(0.4, t.y + dir.y * currentDist.current),
      t.z + dir.z * currentDist.current,
    );
    camera.lookAt(t);
  });

  return null;
}
