import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { BackSide, Color, type FogExp2, type Mesh, Vector3 } from 'three';
import { usePortfolio } from '../store/usePortfolioStore';
import { skyRuntime, updateSky } from './timeOfDay';

const vertexShader = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = p.xyww; // always at the far plane
  }
`;

const fragmentShader = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uHorizon;
  uniform vec3 uBottom;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 col = h > 0.0
      ? mix(uHorizon, uTop, pow(smoothstep(0.0, 0.55, h), 0.8))
      : mix(uHorizon, uBottom, smoothstep(0.0, 0.12, -h));
    float s = max(dot(d, normalize(uSunDir)), 0.0);
    col += uSunColor * (pow(s, 6.0) * 0.35 + pow(s, 64.0) * 0.8); // halo
    col += uSunColor * smoothstep(0.9993, 0.9997, s) * 4.0;        // disc (blooms)
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

/**
 * Gradient sky dome with a sun, plus the per-frame time-of-day update that drives
 * lights, fog and window brightness (see timeOfDay.ts).
 */
export function Sky() {
  const { world } = usePortfolio();
  const dome = useRef<Mesh>(null);
  const scene = useThree((s) => s.scene);
  const uniforms = useMemo(
    () => ({
      uTop: { value: new Color() },
      uHorizon: { value: new Color() },
      uBottom: { value: new Color() },
      uSunColor: { value: new Color() },
      uSunDir: { value: new Vector3(0, 1, 0) },
    }),
    [],
  );

  useFrame(({ clock, camera }) => {
    updateSky(world, clock.elapsedTime);
    uniforms.uTop.value.copy(skyRuntime.skyTop);
    uniforms.uHorizon.value.copy(skyRuntime.skyHorizon);
    uniforms.uBottom.value.copy(skyRuntime.skyBottom);
    uniforms.uSunColor.value.copy(skyRuntime.sunColor);
    uniforms.uSunDir.value.copy(skyRuntime.sunDir);
    if (scene.fog) (scene.fog as FogExp2).color.copy(skyRuntime.fog);
    dome.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={dome} renderOrder={-1} frustumCulled={false}>
      <sphereGeometry args={[300, 32, 16]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={BackSide}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}
