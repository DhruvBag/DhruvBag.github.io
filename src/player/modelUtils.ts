import {
  Box3,
  type Group,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

/**
 * Copy a loaded character (skinned GLB scene) and make it game-ready: own materials,
 * casts shadows, scaled to `height` metres with feet on y = 0, turned to face -Z.
 */
export function prepareCharacter(source: Object3D, height: number): Group {
  const scene = cloneSkinned(source) as Group;
  scene.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    // No environment map in the scene, so fully metallic materials would render black.
    // Soften them on a per-character copy (the cached GLB stays untouched).
    const soften = (m: Material) => {
      const std = m.clone() as MeshStandardMaterial;
      if ('metalness' in std) std.metalness = Math.min(std.metalness, 0.3);
      return std;
    };
    mesh.material = Array.isArray(mesh.material)
      ? mesh.material.map(soften)
      : soften(mesh.material);
  });
  // World matrices must be current or nested scale nodes (common in Mixamo exports) are ignored.
  scene.updateMatrixWorld(true);
  const box = new Box3().setFromObject(scene, true);
  const size = box.getSize(new Vector3());
  const scale = size.y > 0 ? height / size.y : 1;
  scene.scale.setScalar(scale);
  scene.position.y = -box.min.y * scale;
  scene.rotation.y = Math.PI; // models face +Z; our "forward" is -Z
  return scene;
}

/** Free the per-character material copies made by prepareCharacter. */
export function disposeCharacter(model: Object3D) {
  model.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).forEach((m) => m.dispose());
  });
}
