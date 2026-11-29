import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Howl } from 'howler';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { playableStations } from './stations';

/** Plays the selected station's tracks in order, looping the playlist. */
export function RadioSystem() {
  const { radio } = usePortfolio();
  const stations = useMemo(() => playableStations(radio), [radio]);
  const index = useGameStore((s) => s.radioStation);

  useEffect(() => {
    const station = stations[index];
    if (!station) return;
    let track = 0;
    let howl: Howl | null = null;
    let stopped = false;
    const playNext = () => {
      if (stopped) return;
      const src = station.tracks[track % station.tracks.length];
      track++;
      if (!src) return;
      howl?.unload();
      // html5 streams long tracks instead of decoding them fully up front.
      howl = new Howl({
        src: [src],
        html5: true,
        volume: 0.7,
        onend: playNext,
        onloaderror: playNext,
      });
      howl.play();
    };
    playNext();
    return () => {
      stopped = true;
      howl?.unload();
    };
  }, [stations, index]);

  return null;
}

/** Station name flashed at the top of the screen when it changes (Q / R). */
export function RadioToast() {
  const { radio } = usePortfolio();
  const stations = useMemo(() => playableStations(radio), [radio]);
  const index = useGameStore((s) => s.radioStation);
  const flash = useGameStore((s) => s.radioFlash);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (flash === 0) return;
    setVisible(true);
    const t = window.setTimeout(() => setVisible(false), 2200);
    return () => window.clearTimeout(t);
  }, [flash]);

  const label = stations[index]?.name ?? 'Radio off';
  return (
    <div
      className="pointer-events-none fixed inset-x-0 top-6 z-30 flex justify-center"
      aria-live="polite"
    >
      <AnimatePresence>
        {visible && (
          <motion.p
            key={flash}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="font-heading text-3xl tracking-wide text-secondary uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]"
          >
            {label}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
