import { useEffect, useMemo, useRef } from 'react';
import { MeshReflectorMaterial } from '@react-three/drei';
import { CircleGeometry, PlaneGeometry, type BufferGeometry, type InstancedMesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useQuality } from '../store/useQuality';
import { useCityLayout } from './useCityLayout';
import { useInstances, type InstanceSpec } from './instancing';

const ROAD_COLOR = '#24212c';
const DASH_LENGTH = 2.4;
const DASH_GAP = 3.6;
const JUNCTION_CLEAR = 9;

/**
 * Every road segment and plaza merged into one flat mesh (built in the XY plane, then laid
 * down), so the wet-street reflection costs a single extra render pass.
 */
function useRoadGeometry(): BufferGeometry | null {
  const layout = useCityLayout();
  const geometry = useMemo(() => {
    const byId = new Map(layout.nodes.map((n) => [n.id, n]));
    const parts: BufferGeometry[] = [];
    for (const e of layout.edges) {
      const a = byId.get(e.a);
      const b = byId.get(e.b);
      if (!a || !b) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const g = new PlaneGeometry(layout.roadWidth, Math.hypot(dx, dz));
      // Local Y runs along the road; after the -90° X rotation, local y = -world z.
      g.rotateZ(Math.atan2(-dx, -dz));
      g.translate((a.x + b.x) / 2, -(a.z + b.z) / 2, 0);
      parts.push(g);
    }
    for (const n of layout.nodes) {
      const g = new CircleGeometry(layout.roadWidth * 0.9, 32);
      g.translate(n.x, -n.z, 0);
      parts.push(g);
    }
    const merged = parts.length ? mergeGeometries(parts) : null;
    parts.forEach((g) => g.dispose());
    return merged;
  }, [layout]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  return geometry;
}

function LaneDashes() {
  const layout = useCityLayout();
  const mesh = useRef<InstancedMesh>(null);
  const items = useMemo<InstanceSpec[]>(() => {
    const byId = new Map(layout.nodes.map((n) => [n.id, n]));
    const out: InstanceSpec[] = [];
    for (const e of layout.edges) {
      const a = byId.get(e.a);
      const b = byId.get(e.b);
      if (!a || !b) continue;
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const ux = (b.x - a.x) / len;
      const uz = (b.z - a.z) / len;
      const rot = Math.atan2(-uz, ux);
      for (let t = JUNCTION_CLEAR; t < len - JUNCTION_CLEAR; t += DASH_LENGTH + DASH_GAP) {
        out.push({ position: [a.x + ux * t, 0.04, a.z + uz * t], rotationY: rot });
      }
    }
    return out;
  }, [layout]);
  useInstances(mesh, items);
  if (items.length === 0) return null;
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, items.length]} receiveShadow>
      <boxGeometry args={[DASH_LENGTH, 0.01, 0.18]} />
      <meshStandardMaterial
        color="#e9d9a6"
        emissive="#e9d9a6"
        emissiveIntensity={0.25}
        roughness={0.5}
      />
    </instancedMesh>
  );
}

export function Roads() {
  const geometry = useRoadGeometry();
  const quality = useQuality();
  if (!geometry) return null;

  return (
    <group>
      <mesh geometry={geometry} rotation-x={-Math.PI / 2} position-y={0.02} receiveShadow>
        {quality === 'low' ? (
          <meshStandardMaterial color={ROAD_COLOR} roughness={0.55} metalness={0.2} />
        ) : (
          <MeshReflectorMaterial
            key={quality}
            color={ROAD_COLOR}
            resolution={quality === 'high' ? 512 : 256}
            blur={quality === 'high' ? [400, 120] : [200, 60]}
            mixBlur={1}
            mixStrength={2.4}
            mixContrast={1.1}
            depthScale={1}
            minDepthThreshold={0.6}
            maxDepthThreshold={1.4}
            roughness={0.7}
            metalness={0.45}
            mirror={0}
          />
        )}
      </mesh>
      <LaneDashes />
    </group>
  );
}
