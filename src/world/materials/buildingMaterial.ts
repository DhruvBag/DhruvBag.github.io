import { MeshStandardMaterial } from 'three';
import { cityLightUniform } from '../timeOfDay';

/**
 * MeshStandardMaterial for instanced unit boxes that paints a grid of windows on the walls.
 * Window size is measured in metres using each instance's own scale, so tall towers get
 * more floors instead of stretched windows. A per-window hash decides which are lit;
 * lit windows are emissive (and bloom), scaled by the time of day.
 *
 * @param density 0–1 share of windows that are lit at full city-light level.
 */
export function createBuildingMaterial(density: number, roughness = 0.75): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({ roughness, metalness: 0.1 });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uCityLights = cityLightUniform;
    shader.uniforms.uWindowDensity = { value: density };

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        varying vec3 vBLocal;
        varying vec3 vBNormal;
        varying vec3 vBScale;
        varying float vBSeed;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vBScale = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vBSeed = instanceMatrix[3].x * 0.137 + instanceMatrix[3].z * 0.731;
        #else
          vBScale = vec3(1.0);
          vBSeed = 0.0;
        #endif
        vBLocal = (position + vec3(0.5)) * vBScale; // metres from the building's corner
        vBNormal = normal;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uCityLights;
        uniform float uWindowDensity;
        varying vec3 vBLocal;
        varying vec3 vBNormal;
        varying vec3 vBScale;
        varying float vBSeed;

        // x: inside a window pane, y: lit (0/1), z: colour pick
        vec3 windowInfo() {
          if (abs(vBNormal.y) > 0.5) return vec3(0.0); // roofs
          bool sideX = abs(vBNormal.x) > 0.5;
          float along = sideX ? vBLocal.z : vBLocal.x;
          float faceWidth = sideX ? vBScale.z : vBScale.x;
          float up = vBLocal.y;
          if (along < 0.6 || along > faceWidth - 0.6 || up < 1.2 || up > vBScale.y - 1.0) return vec3(0.0);
          vec2 cell = vec2((along - 0.6) / 2.1, (up - 1.2) / 3.1);
          vec2 f = fract(cell);
          float pane = step(0.2, f.x) * step(f.x, 0.8) * step(0.22, f.y) * step(f.y, 0.78);
          float face = vBNormal.x * 3.1 + vBNormal.z * 7.3;
          float h = fract(sin(dot(floor(cell) + vec2(face, vBSeed), vec2(12.9898, 78.233))) * 43758.5453);
          return vec3(pane, step(1.0 - uWindowDensity, h), fract(h * 13.7));
        }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        vec3 bWin = windowInfo();
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.04, 0.05, 0.08), bWin.x * 0.8);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        vec3 bWarm = vec3(1.0, 0.72, 0.42);
        vec3 bCool = vec3(0.45, 0.85, 1.0);
        vec3 bTint = bWin.z > 0.75 ? bCool : bWarm;
        totalEmissiveRadiance += bTint * bWin.x * bWin.y * uCityLights * 2.0;`,
      );
  };
  mat.customProgramCacheKey = () => 'building-windows-v1';
  return mat;
}
