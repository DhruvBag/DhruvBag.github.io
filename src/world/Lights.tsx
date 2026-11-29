import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { AmbientLight, DirectionalLight, HemisphereLight } from 'three';
import { playerRuntime } from '../store/useGameStore';
import { useQuality } from '../store/useQuality';
import { skyRuntime } from './timeOfDay';

const SUN_DISTANCE = 70;
const SHADOW_EXTENT = 45;

/**
 * One shadow-casting sun (direction/colour from the time of day) whose tight shadow
 * camera follows the player, plus sky/ground fill light.
 */
export function Lights() {
  const sun = useRef<DirectionalLight>(null);
  const hemi = useRef<HemisphereLight>(null);
  const ambient = useRef<AmbientLight>(null);
  const scene = useThree((s) => s.scene);
  const quality = useQuality();
  const mapSize = quality === 'high' ? 2048 : 1024;

  useEffect(() => {
    const light = sun.current;
    if (!light) return;
    scene.add(light.target);
    return () => {
      scene.remove(light.target);
    };
  }, [scene, mapSize]); // the light remounts when the shadow map size changes

  useFrame(() => {
    const light = sun.current;
    if (light) {
      const [x, , z] = playerRuntime.position;
      // Snap to a coarse grid so shadow edges don't shimmer while walking.
      const sx = Math.round(x / 2) * 2;
      const sz = Math.round(z / 2) * 2;
      const d = skyRuntime.sunDir;
      light.position.set(sx + d.x * SUN_DISTANCE, d.y * SUN_DISTANCE, sz + d.z * SUN_DISTANCE);
      light.target.position.set(sx, 0, sz);
      light.color.copy(skyRuntime.sunColor);
      light.intensity = skyRuntime.sunIntensity;
    }
    if (hemi.current) {
      hemi.current.color.copy(skyRuntime.hemiSky);
      hemi.current.groundColor.copy(skyRuntime.hemiGround);
      hemi.current.intensity = skyRuntime.hemiIntensity;
    }
    if (ambient.current) ambient.current.color.copy(skyRuntime.hemiGround);
  });

  return (
    <>
      <hemisphereLight ref={hemi} />
      <ambientLight ref={ambient} intensity={0.6} />
      <directionalLight
        key={mapSize}
        ref={sun}
        castShadow
        shadow-mapSize={[mapSize, mapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.05}
        shadow-camera-left={-SHADOW_EXTENT}
        shadow-camera-right={SHADOW_EXTENT}
        shadow-camera-top={SHADOW_EXTENT}
        shadow-camera-bottom={-SHADOW_EXTENT}
        shadow-camera-near={1}
        shadow-camera-far={160}
      />
    </>
  );
}
