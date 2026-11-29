import { useRef, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';

interface Props {
  /** World XZ point the distance is measured from (usually a district centre). */
  x: number;
  z: number;
  /** Hide children when the camera is further than this. */
  distance: number;
  children: ReactNode;
}

/**
 * Cheap LOD: hides small decor (signs, trees, cranes…) when the camera is far away, where
 * fog would mostly hide it anyway. Toggles `visible` per frame, so no React re-renders.
 */
export function DistanceCull({ x, z, distance, children }: Props) {
  const group = useRef<Group>(null);
  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    const visible = Math.hypot(camera.position.x - x, camera.position.z - z) < distance;
    if (g.visible !== visible) g.visible = visible;
  });
  return <group ref={group}>{children}</group>;
}
