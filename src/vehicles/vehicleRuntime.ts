import type { RapierCollider } from '@react-three/rapier';

/**
 * Per-frame state of the car being driven, outside React (read by the camera, HUD and
 * audio every frame). `exitRequested` is set by the E key and consumed by the controller,
 * which owns the physics needed to find a safe spot to step out.
 */
export const vehicleRuntime = {
  collider: null as RapierCollider | null,
  /** Signed forward speed, m/s (negative = reversing). */
  speed: 0,
  throttle: 0,
  braking: false,
  exitRequested: false,
  /** Current XZ position of every vehicle (parked cars can roll after you get out). */
  positions: new Map<string, { x: number; z: number }>(),
};
