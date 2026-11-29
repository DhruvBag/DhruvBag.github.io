import { useGameStore, type QualityTier } from './useGameStore';

/** Effective graphics tier: the user's choice, or the auto tier when set to "auto". */
export function useQuality(): QualityTier {
  return useGameStore((s) => (s.settings.quality === 'auto' ? s.autoTier : s.settings.quality));
}
