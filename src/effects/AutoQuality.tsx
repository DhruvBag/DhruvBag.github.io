import { PerformanceMonitor } from '@react-three/drei';
import { useGameStore } from '../store/useGameStore';

/**
 * When graphics are on "Auto", watches the frame rate and steps the quality tier down
 * when it drops (and back up when there's headroom). Manual Low/Medium/High is left alone.
 */
export function AutoQuality() {
  const step = (dir: 1 | -1) => {
    const s = useGameStore.getState();
    if (s.settings.quality === 'auto' && s.entered) s.stepAutoTier(dir);
  };
  return (
    <PerformanceMonitor
      bounds={(refreshRate) => (refreshRate > 90 ? [50, 80] : [45, 58])}
      flipflops={4}
      onDecline={() => step(-1)}
      onIncline={() => step(1)}
      onFallback={() => {
        const s = useGameStore.getState();
        if (s.settings.quality === 'auto') {
          s.stepAutoTier(-1);
          s.stepAutoTier(-1);
        }
      }}
    />
  );
}
