import { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';

const SHOW_MS = 3200;

/** Big "MISSION PASSED" banner shown the first time a mission card is closed. */
export function MissionPassed() {
  const { ui } = usePortfolio();
  const passed = useGameStore((s) => s.missionPassed);
  const clear = useGameStore((s) => s.clearMissionPassed);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (!passed) return;
    const t = window.setTimeout(clear, SHOW_MS);
    return () => window.clearTimeout(t);
  }, [passed, clear]);

  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-[28%] z-30 flex justify-center"
      aria-live="polite"
    >
      <AnimatePresence>
        {passed && (
          <motion.div
            key={passed.key}
            className="flex flex-col items-center"
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.6 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.92 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          >
            <div className="bg-gradient-to-r from-transparent via-black/60 to-transparent px-24 py-3">
              <p className="font-heading text-5xl tracking-wide text-accent uppercase drop-shadow-[0_3px_0_rgba(0,0,0,0.85)] sm:text-7xl">
                {ui.missionPassedText}
              </p>
            </div>
            {ui.missionPassedSubtext && (
              <motion.p
                className="mt-1 font-heading text-2xl tracking-wide text-white uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.85)]"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: reduce ? 0 : 0.35 }}
              >
                {ui.missionPassedSubtext}
              </motion.p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
