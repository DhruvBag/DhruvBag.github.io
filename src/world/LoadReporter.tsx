import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { useLoadStore } from '../store/useLoadStore';

/**
 * Pushes drei's asset-loading progress into the loading-screen store. Subscribes outside
 * React rendering and defers the write: loaders start inside other components' renders,
 * and a synchronous store update there triggers React's "update while rendering" error.
 */
export function AssetProgressReporter() {
  useEffect(() => {
    const push = (s: ReturnType<typeof useProgress.getState>) =>
      queueMicrotask(() =>
        useLoadStore
          .getState()
          .set({ assetsActive: s.active, assetProgress: s.progress, assetTotal: s.total }),
      );
    push(useProgress.getState());
    return useProgress.subscribe(push);
  }, []);
  return null;
}

/** Place inside the world's Suspense boundary: fires once the world has rendered a frame. */
export function FirstFrameReporter() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    useLoadStore.getState().set({ firstFrame: true });
  });
  return null;
}
