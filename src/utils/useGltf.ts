import { useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';
import type { WebGLRenderer } from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { asset } from './asset';

let ktx2: KTX2Loader | null = null;

function getKtx2(gl: WebGLRenderer): KTX2Loader {
  if (!ktx2) ktx2 = new KTX2Loader().setTranscoderPath(asset('basis/')).detectSupport(gl);
  return ktx2;
}

/**
 * Load a GLB that may be Meshopt-compressed and/or use KTX2 textures — the output of
 * `scripts/optimize-models.sh`. Plain GLBs load too.
 */
export function useGltf(url: string) {
  const gl = useThree((s) => s.gl);
  return useGLTF(url, false, true, (loader) => {
    // drei types its GLTFLoader with three-stdlib's classes; three's KTX2Loader is the same
    // loader at runtime, the declaration files just differ (e.g. dispose() return type).
    loader.setKTX2Loader(getKtx2(gl) as unknown as Parameters<typeof loader.setKTX2Loader>[0]);
  });
}
