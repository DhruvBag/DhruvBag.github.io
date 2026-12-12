import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import { Euler, type Group, Quaternion } from 'three';
import { playerRuntime, selectInputLocked, useGameStore } from '../store/useGameStore';
import { readMoveInput } from '../utils/input';
import { damp } from '../utils/coords';
import { audio } from '../audio/AudioManager';
import { vehicleRuntime } from './vehicleRuntime';

export const CAR = {
  halfExtents: [0.95, 0.62, 2.2] as [number, number, number],
  /** Collider centre above the ground. */
  centerY: 0.67, // half height + controller offset: where the KCC actually rests the box
  wheelRadius: 0.36,
  maxSpeed: 30, // m/s ≈ 108 km/h
  reverseMax: 9,
  accel: 13,
  brake: 28,
  rolling: 1.5,
  drag: 0.25,
  steerRate: 2.1, // rad/s at low-mid speed
  grip: 9,
  handbrakeGrip: 1.3,
  gravity: -25,
  exitMaxSpeed: 8,
} as const;

type KCC = ReturnType<ReturnType<typeof useRapier>['world']['createCharacterController']>;

interface Options {
  id: string;
  spawn: [number, number, number];
  rotationY: number;
  body: RefObject<RapierRigidBody | null>;
  collider: RefObject<RapierCollider | null>;
  chassis: RefObject<Group | null>;
  wheels: RefObject<Array<Group | null>>;
  stationCount: number;
}

const q = new Quaternion();
const e = new Euler();

/**
 * Arcade car on Rapier's kinematic character controller: throttle/brake/reverse with
 * drag, speed-scaled steering, lateral grip (handbrake = drift), wall sliding and crash
 * stops. While driven it stands in for the player in `playerRuntime`, so the camera,
 * minimap, GPS and districts keep working unchanged.
 */
export function useVehicleController({
  id,
  spawn,
  rotationY,
  body,
  collider,
  chassis,
  wheels,
  stationCount,
}: Options) {
  const { world, rapier } = useRapier();
  const kcc = useRef<KCC | null>(null);
  const state = useRef({
    vx: 0,
    vz: 0,
    vy: 0,
    yaw: rotationY,
    steer: 0,
    driving: false,
    pitch: 0,
    roll: 0,
    lastFwd: 0,
  });

  useEffect(() => {
    const [x, , z] = spawn;
    vehicleRuntime.positions.set(id, { x, z });
    return () => void vehicleRuntime.positions.delete(id);
  }, [id, spawn]);

  useEffect(() => {
    const c = world.createCharacterController(0.05);
    c.setUp({ x: 0, y: 1, z: 0 });
    c.setSlideEnabled(true);
    c.enableSnapToGround(0.5);
    c.enableAutostep(0.3, 0.3, false);
    c.setMaxSlopeClimbAngle((40 * Math.PI) / 180);
    kcc.current = c;
    return () => {
      world.removeCharacterController(c);
      kcc.current = null;
    };
  }, [world]);

  useFrame((_, rawDt) => {
    const rb = body.current;
    const col = collider.current;
    const c = kcc.current;
    if (!rb || !col || !c) return;
    const dt = Math.min(rawDt, 1 / 20);
    const s = state.current;
    const store = useGameStore.getState();
    const driving = store.drivingVehicleId === id;

    // Enter / leave transitions.
    if (driving !== s.driving) {
      s.driving = driving;
      if (driving) {
        vehicleRuntime.collider = col;
        audio.startEngine();
        if (stationCount > 0 && store.radioStation === -1) store.setRadioStation(0);
      } else {
        audio.stopEngine();
        if (vehicleRuntime.collider === col) vehicleRuntime.collider = null;
      }
    }

    if (driving && store.teleportTo) {
      const [tx, ty, tz] = store.teleportTo;
      const target = { x: tx, y: ty + CAR.centerY + 0.1, z: tz };
      rb.setTranslation(target, true); // immediate, so a frame without a physics step can't undo it
      rb.setNextKinematicTranslation(target);
      vehicleRuntime.positions.set(id, { x: tx, z: tz });
      s.vx = s.vz = s.vy = 0;
      store.clearTeleport();
      return;
    }

    const locked = selectInputLocked(store);
    const input = driving && !locked ? readMoveInput() : { x: 0, y: 0, run: false, jump: false };
    const pos = rb.translation();
    const idle = !driving && Math.hypot(s.vx, s.vz) < 0.05 && Math.abs(s.vy) < 0.05;
    if (idle) return; // parked: nothing to simulate

    // Heading after steering; velocity is re-split into forward + lateral parts each frame.
    const absPrev = Math.abs(s.lastFwd);
    s.steer += (-input.x - s.steer) * damp(8, dt);
    const speedFactor = Math.min(1, absPrev / 5) * (1 - 0.45 * Math.min(1, absPrev / CAR.maxSpeed));
    s.yaw +=
      s.steer *
      CAR.steerRate *
      speedFactor *
      Math.sign(s.lastFwd || 1) *
      (input.jump ? 1.35 : 1) *
      dt;
    const hx = -Math.sin(s.yaw);
    const hz = -Math.cos(s.yaw);
    let fwd = s.vx * hx + s.vz * hz;
    let lx = s.vx - hx * fwd;
    let lz = s.vz - hz * fwd;

    const throttle = input.y;
    let braking = false;
    if (throttle > 0.05) {
      if (fwd < -0.5) {
        fwd += CAR.brake * throttle * dt;
        braking = true;
      } else fwd += CAR.accel * throttle * (1 - Math.max(0, fwd) / CAR.maxSpeed) * dt;
    } else if (throttle < -0.05) {
      if (fwd > 0.5) {
        fwd += CAR.brake * throttle * dt;
        braking = true;
      } else fwd = Math.max(-CAR.reverseMax, fwd + CAR.accel * 0.6 * throttle * dt);
    } else {
      fwd -=
        Math.sign(fwd) * Math.min(Math.abs(fwd), (CAR.rolling + CAR.drag * Math.abs(fwd)) * dt);
    }
    if (input.jump) {
      fwd -= Math.sign(fwd) * Math.min(Math.abs(fwd), 10 * dt);
      braking = true;
    }
    const grip = input.jump ? CAR.handbrakeGrip : CAR.grip;
    const keep = Math.exp(-grip * dt);
    lx *= keep;
    lz *= keep;
    s.vx = hx * fwd + lx;
    s.vz = hz * fwd + lz;

    // Gravity + snap-to-ground via the controller.
    const grounded = c.computedGrounded();
    if (grounded && s.vy < 0) s.vy = -1;
    s.vy = Math.max(-40, s.vy + CAR.gravity * dt);

    c.computeColliderMovement(
      col,
      { x: s.vx * dt, y: s.vy * dt, z: s.vz * dt },
      rapier.QueryFilterFlags.EXCLUDE_SENSORS,
    );
    const move = c.computedMovement();
    const next = { x: pos.x + move.x, y: pos.y + move.y, z: pos.z + move.z };
    rb.setNextKinematicTranslation(next);
    vehicleRuntime.positions.set(id, { x: next.x, z: next.z });
    rb.setNextKinematicRotation(q.setFromEuler(e.set(0, s.yaw, 0)));

    // Hitting something: keep only the motion the world allowed (slides along walls).
    if (dt > 0) {
      const ax = move.x / dt;
      const az = move.z / dt;
      if (Math.hypot(ax, az) < Math.hypot(s.vx, s.vz) * 0.8) {
        s.vx = ax * 0.6;
        s.vz = az * 0.6;
      }
      if (move.y > s.vy * dt + 1e-4 && s.vy < 0) s.vy = 0;
    }
    const finalFwd = s.vx * hx + s.vz * hz;

    // Visuals: body pitch/roll from acceleration, wheels spin and steer.
    const longAccel = dt > 0 ? (finalFwd - s.lastFwd) / dt : 0;
    const latSpeed = s.vx * -hz + s.vz * hx;
    s.pitch += (Math.max(-0.06, Math.min(0.06, longAccel * 0.004)) - s.pitch) * damp(6, dt);
    s.roll +=
      (Math.max(-0.08, Math.min(0.08, -latSpeed * 0.02 - s.steer * Math.abs(finalFwd) * 0.002)) -
        s.roll) *
      damp(6, dt);
    s.lastFwd = finalFwd;
    if (chassis.current) {
      chassis.current.rotation.x = s.pitch;
      chassis.current.rotation.z = s.roll;
    }
    wheels.current?.forEach((w, i) => {
      if (!w) return;
      w.rotation.x -= (finalFwd * dt) / CAR.wheelRadius;
      if (i < 2) w.rotation.y = s.steer * 0.5; // front wheels
    });

    if (!driving) return;

    playerRuntime.position[0] = next.x;
    playerRuntime.position[1] = next.y - CAR.centerY;
    playerRuntime.position[2] = next.z;
    playerRuntime.yaw = s.yaw;
    playerRuntime.speed = Math.abs(finalFwd);
    playerRuntime.grounded = grounded;
    vehicleRuntime.speed = finalFwd;
    vehicleRuntime.throttle = Math.max(0, Math.abs(throttle));
    vehicleRuntime.braking = braking;
    audio.setEngine(Math.min(1, Math.abs(finalFwd) / CAR.maxSpeed), Math.abs(throttle));

    if (vehicleRuntime.exitRequested) {
      vehicleRuntime.exitRequested = false;
      if (Math.abs(finalFwd) > CAR.exitMaxSpeed) {
        store.pushToast({ title: 'Slow down to get out' });
        return;
      }
      // Try the driver's side, then passenger side, behind, in front.
      const rx = Math.cos(s.yaw);
      const rz = -Math.sin(s.yaw);
      const candidates: Array<[number, number]> = [
        [-rx * 2.4, -rz * 2.4],
        [rx * 2.4, rz * 2.4],
        [-hx * 3.8, -hz * 3.8],
        [hx * 3.8, hz * 3.8],
      ];
      const capsule = new rapier.Capsule(0.5, 0.35);
      const spot = candidates.find(([ox, oz]) => {
        const hit = world.intersectionWithShape(
          { x: next.x + ox, y: 1, z: next.z + oz },
          { x: 0, y: 0, z: 0, w: 1 },
          capsule,
          rapier.QueryFilterFlags.EXCLUDE_SENSORS,
          undefined,
          col,
        );
        return !hit;
      });
      if (!spot) {
        store.pushToast({ title: 'No room to get out here' });
        return;
      }
      s.vx *= 0.3;
      s.vz *= 0.3;
      store.exitVehicle();
      store.teleport([next.x + spot[0], 0, next.z + spot[1]]);
      playerRuntime.cameraYaw = s.yaw;
      if (store.radioStation !== -1) store.setRadioStation(-1);
    }
  });
}
