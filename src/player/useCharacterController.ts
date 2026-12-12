import { useEffect, useRef, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { useRapier, type RapierCollider, type RapierRigidBody } from '@react-three/rapier';
import type { Group } from 'three';
import { playerRuntime, selectInputLocked, useGameStore } from '../store/useGameStore';
import { readMoveInput } from '../utils/input';
import { gpsRuntime } from '../nav/gpsRuntime';
import { angleDelta, damp } from '../utils/coords';

export const PLAYER = {
  radius: 0.35,
  halfHeight: 0.5, // capsule cylinder half-height → total height 1.7
  walkSpeed: 4.2,
  runSpeed: 8.5,
  accel: 10, // how quickly we reach target speed (higher = snappier)
  decel: 12,
  turnRate: 12,
  jumpVelocity: 6.5,
  gravity: -22,
  maxFall: -40,
} as const;

/** Distance from the capsule centre to the feet. */
export const PLAYER_FOOT_OFFSET = PLAYER.halfHeight + PLAYER.radius;

/** Unit XZ direction toward the next GPS route point at least a couple of units away. */
function autoWalkDirection(x: number, z: number): [number, number] | null {
  for (const [px, pz] of gpsRuntime.route) {
    const dx = px - x;
    const dz = pz - z;
    const d = Math.hypot(dx, dz);
    if (d > 2) return [dx / d, dz / d];
  }
  return null;
}

type KinematicCharacterController = ReturnType<
  ReturnType<typeof useRapier>['world']['createCharacterController']
>;

interface Refs {
  body: RefObject<RapierRigidBody | null>;
  collider: RefObject<RapierCollider | null>;
  visual: RefObject<Group | null>;
}

/**
 * Kinematic character controller on Rapier's KCC: slides along walls, autosteps small
 * ledges, snaps to the ground on slopes. Horizontal velocity eases toward the input target
 * so starts and stops have weight.
 */
export function useCharacterController({ body, collider, visual }: Refs) {
  const { world } = useRapier();
  const controller = useRef<KinematicCharacterController | null>(null);
  const velocity = useRef({ x: 0, y: 0, z: 0 });
  const jumpHeld = useRef(false);
  const wasDriving = useRef(false);

  useEffect(() => {
    const c = world.createCharacterController(0.02);
    c.setUp({ x: 0, y: 1, z: 0 });
    c.setSlideEnabled(true);
    c.enableAutostep(0.45, 0.25, false);
    c.enableSnapToGround(0.4);
    c.setMaxSlopeClimbAngle((50 * Math.PI) / 180);
    c.setMinSlopeSlideAngle((35 * Math.PI) / 180);
    c.setApplyImpulsesToDynamicBodies(true);
    controller.current = c;
    return () => {
      world.removeCharacterController(c);
      controller.current = null;
    };
  }, [world]);

  useFrame((_, rawDt) => {
    const rb = body.current;
    const col = collider.current;
    const kcc = controller.current;
    if (!rb || !col || !kcc) return;
    const dt = Math.min(rawDt, 1 / 20); // avoid tunnelling after tab switches

    // Teleport requests (fast travel, debug) bypass physics for one frame.
    const state = useGameStore.getState();

    // In a car: the player is hidden and its collider disabled; the car drives playerRuntime.
    const driving = state.drivingVehicleId !== null;
    if (driving !== wasDriving.current) {
      wasDriving.current = driving;
      col.setEnabled(!driving);
      if (visual.current) visual.current.visible = !driving;
      velocity.current = { x: 0, y: 0, z: 0 };
    }
    if (driving) return;

    const { teleportTo, clearTeleport } = state;
    const inputLocked = selectInputLocked(state);
    if (teleportTo) {
      const target = {
        x: teleportTo[0],
        y: teleportTo[1] + PLAYER_FOOT_OFFSET + 0.1,
        z: teleportTo[2],
      };
      // Move now, not just "next step": if another frame runs before physics steps, it would
      // read the old position and overwrite a next-translation-only teleport.
      rb.setTranslation(target, true);
      rb.setNextKinematicTranslation(target);
      velocity.current = { x: 0, y: 0, z: 0 };
      clearTeleport();
      return;
    }

    const input = inputLocked ? { x: 0, y: 0, run: false, jump: false } : readMoveInput();
    const pos0 = rb.translation();
    const v = velocity.current;

    // Camera-relative wish direction.
    const camYaw = playerRuntime.cameraYaw;
    const fx = -Math.sin(camYaw);
    const fz = -Math.cos(camYaw);
    const rx = Math.cos(camYaw);
    const rz = -Math.sin(camYaw);
    let wishX = fx * input.y + rx * input.x;
    let wishZ = fz * input.y + rz * input.x;

    // Auto-walk (mobile): follow the GPS route until the player steers manually.
    if (state.autoWalk && !inputLocked) {
      if (Math.hypot(input.x, input.y) > 0.15) {
        state.setAutoWalk(false);
      } else {
        const dir = autoWalkDirection(pos0.x, pos0.z);
        if (dir) {
          wishX = dir[0];
          wishZ = dir[1];
        }
      }
    }
    const wishLen = Math.hypot(wishX, wishZ);
    const targetSpeed =
      wishLen > 0.01 ? (input.run ? PLAYER.runSpeed : PLAYER.walkSpeed) * Math.min(1, wishLen) : 0;
    const tx = wishLen > 0.01 ? (wishX / wishLen) * targetSpeed : 0;
    const tz = wishLen > 0.01 ? (wishZ / wishLen) * targetSpeed : 0;

    const k = damp(targetSpeed > 0 ? PLAYER.accel : PLAYER.decel, dt);
    v.x += (tx - v.x) * k;
    v.z += (tz - v.z) * k;

    // Gravity and jump.
    const grounded = kcc.computedGrounded();
    if (grounded && v.y < 0) v.y = -1; // small stick-down force keeps snap-to-ground engaged
    if (input.jump && !jumpHeld.current && grounded) v.y = PLAYER.jumpVelocity;
    jumpHeld.current = input.jump;
    v.y = Math.max(PLAYER.maxFall, v.y + PLAYER.gravity * dt);

    kcc.computeColliderMovement(col, { x: v.x * dt, y: v.y * dt, z: v.z * dt });
    const move = kcc.computedMovement();
    const pos = pos0;
    const next = { x: pos.x + move.x, y: pos.y + move.y, z: pos.z + move.z };
    rb.setNextKinematicTranslation(next);

    // If we hit a wall, bleed off the blocked part of velocity so we don't "stick".
    if (dt > 0) {
      v.x = move.x / dt;
      v.z = move.z / dt;
      if (move.y > v.y * dt + 1e-4 && v.y < 0) v.y = 0; // landed
      if (move.y < v.y * dt - 1e-4 && v.y > 0) v.y = 0; // bonked head
    }

    // Face movement direction, smoothly.
    const speed = Math.hypot(v.x, v.z);
    if (speed > 0.3) {
      const targetYaw = Math.atan2(-v.x, -v.z);
      playerRuntime.yaw += angleDelta(playerRuntime.yaw, targetYaw) * damp(PLAYER.turnRate, dt);
    }
    if (visual.current) visual.current.rotation.y = playerRuntime.yaw;

    playerRuntime.position[0] = next.x;
    playerRuntime.position[1] = next.y - PLAYER_FOOT_OFFSET;
    playerRuntime.position[2] = next.z;
    playerRuntime.speed = speed;
    playerRuntime.grounded = grounded;
  });
}
