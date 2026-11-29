import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, UniformsLib, UniformsUtils, Vector3 } from 'three';
import { skyRuntime } from './timeOfDay';

const vertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec3 vWorld;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

const fragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform vec3 uDeep;
  uniform vec3 uSky;
  uniform vec3 uSunColor;
  uniform vec3 uSunDir;
  varying vec3 vWorld;
  void main() {
    vec2 p = vWorld.xz;
    // Cheap analytic waves → perturbed normal.
    float t = uTime;
    vec2 g = vec2(
      cos(p.x * 0.35 + t * 1.1) * 0.6 + cos((p.x + p.y) * 0.9 + t * 1.7) * 0.25,
      cos(p.y * 0.3 - t * 0.9) * 0.6 + cos((p.x - p.y) * 0.8 + t * 1.3) * 0.25
    ) * 0.08;
    vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
    vec3 v = normalize(cameraPosition - vWorld);
    float fresnel = pow(1.0 - max(dot(n, v), 0.0), 3.0);
    vec3 col = mix(uDeep, uSky, clamp(fresnel * 1.2, 0.0, 1.0));
    vec3 r = reflect(-v, n);
    float glint = pow(max(dot(r, normalize(uSunDir)), 0.0), 180.0);
    col += uSunColor * glint * 3.0;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** Animated sea surrounding the island city; tinted by the sky and glinting in the sun. */
export function Water() {
  const uniforms = useMemo(
    () => ({
      ...UniformsUtils.clone(UniformsLib.fog),
      uTime: { value: 0 },
      uDeep: { value: new Color('#0d2236') },
      uSky: { value: new Color() },
      uSunColor: { value: new Color() },
      uSunDir: { value: new Vector3(0, 1, 0) },
    }),
    [],
  );

  useFrame(({ clock }) => {
    uniforms.uTime.value = clock.elapsedTime;
    uniforms.uSky.value.copy(skyRuntime.skyHorizon);
    uniforms.uSunColor.value.copy(skyRuntime.sunColor);
    uniforms.uSunDir.value.copy(skyRuntime.sunDir);
  });

  return (
    <mesh rotation-x={-Math.PI / 2} position-y={-0.35}>
      <planeGeometry args={[1400, 1400]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        fog
      />
    </mesh>
  );
}
