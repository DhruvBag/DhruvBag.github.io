import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';

const SHOW_MS = 3500;

/** GTA-style district name in the bottom-right whenever the player enters a new district. */
export function DistrictTitle() {
  const { districts } = usePortfolio();
  const currentId = useGameStore((s) => s.currentDistrictId);
  const touch = useGameStore((s) => s.touch);
  const [shown, setShown] = useState<{ id: string; key: number } | null>(null);

  useEffect(() => {
    if (!currentId) return;
    setShown({ id: currentId, key: Date.now() });
    const t = window.setTimeout(() => setShown(null), SHOW_MS);
    return () => window.clearTimeout(t);
  }, [currentId]);

  const district = shown ? districts.find((d) => d.id === shown.id) : undefined;

  return (
    <div
      className={`pointer-events-none fixed z-20 ${
        touch
          ? 'inset-x-0 top-[38%] text-center'
          : 'right-5 bottom-6 text-right sm:right-8 sm:bottom-8'
      }`}
    >
      <AnimatePresence>
        {district && shown && (
          <motion.div
            key={shown.key}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 20 }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            role="status"
          >
            <p
              className="font-heading text-4xl tracking-wide uppercase drop-shadow-[0_3px_0_rgba(0,0,0,0.9)] sm:text-6xl"
              style={{ color: district.themeColor }}
            >
              {district.name}
            </p>
            {district.description && (
              <p className="mt-1 text-sm text-white/85 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
                {district.description}
              </p>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
