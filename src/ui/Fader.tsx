import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useGameStore } from '../store/useGameStore';

const FADE_MS = 280;
const HOLD_MS = 320;

/** Fast travel: fade to black, teleport while hidden, fade back in. */
export function Fader() {
  const travelTo = useGameStore((s) => s.travelTo);
  const [black, setBlack] = useState(false);

  useEffect(() => {
    if (!travelTo) return;
    setBlack(true);
    const { teleport, clearTravel } = useGameStore.getState();
    const t1 = window.setTimeout(() => teleport(travelTo), FADE_MS);
    const t2 = window.setTimeout(() => {
      clearTravel();
      setBlack(false);
    }, FADE_MS + HOLD_MS);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [travelTo]);

  return (
    <motion.div
      className="pointer-events-none fixed inset-0 z-50 bg-black"
      initial={false}
      animate={{ opacity: black ? 1 : 0 }}
      transition={{ duration: FADE_MS / 1000, ease: 'easeInOut' }}
      aria-hidden
    />
  );
}
