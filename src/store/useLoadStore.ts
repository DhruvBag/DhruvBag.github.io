import { create } from 'zustand';

/**
 * Loading progress for the loading screen. Lives in the main bundle (no three.js);
 * the lazily loaded Game chunk reports into it.
 */
interface LoadStore {
  /** The Game chunk (three.js, Rapier, world code) has downloaded and mounted. */
  chunkLoaded: boolean;
  /** drei useProgress: asset loader progress 0–100 and item counts. */
  assetProgress: number;
  assetTotal: number;
  assetsActive: boolean;
  /** The first frame has rendered, so physics and the world are initialised. */
  firstFrame: boolean;
  set: (patch: Partial<Omit<LoadStore, 'set'>>) => void;
}

export const useLoadStore = create<LoadStore>((set) => ({
  chunkLoaded: false,
  assetProgress: 0,
  assetTotal: 0,
  assetsActive: false,
  firstFrame: false,
  set: (patch) => set(patch),
}));

/** Weighted 0–1 progress: chunk download, asset loading, first rendered frame. */
export function overallProgress(s: LoadStore): number {
  const chunk = s.chunkLoaded ? 1 : 0;
  const assets = s.assetTotal > 0 ? s.assetProgress / 100 : s.firstFrame ? 1 : 0;
  const frame = s.firstFrame ? 1 : 0;
  return 0.35 * chunk + 0.5 * assets + 0.15 * frame;
}

export const selectLoadReady = (s: LoadStore): boolean =>
  s.chunkLoaded && s.firstFrame && !s.assetsActive;
