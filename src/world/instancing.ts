import { useLayoutEffect, type RefObject } from 'react';
import { Color, Euler, type InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';

export interface InstanceSpec {
  position: [number, number, number];
  rotationY?: number;
  scale?: [number, number, number];
  color?: string;
  /** Multiplies the colour; > 1 pushes neon into bloom range. */
  intensity?: number;
}

const m = new Matrix4();
const q = new Quaternion();
const e = new Euler();
const p = new Vector3();
const s = new Vector3();
const c = new Color();

/** Write instance matrices (and colours) whenever `items` changes. */
export function useInstances(ref: RefObject<InstancedMesh | null>, items: InstanceSpec[]) {
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      q.setFromEuler(e.set(0, it.rotationY ?? 0, 0));
      p.set(...it.position);
      s.set(...(it.scale ?? [1, 1, 1]));
      mesh.setMatrixAt(i, m.compose(p, q, s));
      if (it.color) mesh.setColorAt(i, c.set(it.color).multiplyScalar(it.intensity ?? 1));
    });
    mesh.count = items.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [ref, items]);
}

/** Rotate a local XZ offset by a Y rotation (three.js convention). */
export function rotateXZ(x: number, z: number, rotY: number): [number, number] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [x * cos + z * sin, -x * sin + z * cos];
}
