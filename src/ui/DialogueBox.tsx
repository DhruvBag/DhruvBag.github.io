import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { audio } from '../audio/AudioManager';

const CHAR_MS = 28;

/**
 * NPC conversation (E near an NPC). Types each line out; E, Space/Enter on the box or a
 * click/tap finishes the line, then moves on. Esc closes (see useHotkeys).
 */
export function DialogueBox() {
  const { npcs } = usePortfolio();
  const dialogue = useGameStore((s) => s.dialogue);
  const advance = useGameStore((s) => s.advanceDialogue);
  const touch = useGameStore((s) => s.touch);
  const reduce = useReducedMotion();
  const npc = dialogue ? npcs.find((n) => n.id === dialogue.npcId) : undefined;
  const line = npc && dialogue ? (npc.dialogue[dialogue.line] ?? '') : '';
  const [shown, setShown] = useState(0);
  const box = useRef<HTMLButtonElement>(null);

  // Typewriter: reveal the current line a character at a time.
  useEffect(() => {
    if (!line) return;
    if (reduce) {
      setShown(line.length);
      return;
    }
    setShown(0);
    let i = 0;
    const t = window.setInterval(() => {
      i++;
      setShown(i);
      if (i % 3 === 0) audio.play('talk', i);
      if (i >= line.length) window.clearInterval(t);
    }, CHAR_MS);
    return () => window.clearInterval(t);
  }, [line, reduce]);

  useEffect(() => {
    if (npc) box.current?.focus();
  }, [npc]);

  const typing = shown < line.length;
  const next = () => {
    if (!npc) return;
    if (typing) setShown(line.length);
    else advance(npc.dialogue.length);
  };

  // E: finish typing first, then advance (the InteractionSystem's E handler advances lines).
  useEffect(() => {
    if (!typing) return;
    const finish = (e: KeyboardEvent) => {
      if (e.code !== 'KeyE') return;
      e.stopImmediatePropagation();
      setShown(line.length);
    };
    window.addEventListener('keydown', finish, true);
    return () => window.removeEventListener('keydown', finish, true);
  }, [typing, line]);

  const isLast = npc && dialogue ? dialogue.line >= npc.dialogue.length - 1 : true;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-30 flex justify-center px-4 sm:bottom-10">
      <AnimatePresence>
        {npc && (
          <motion.button
            ref={box}
            key={npc.id}
            type="button"
            onClick={next}
            className="pointer-events-auto w-full max-w-2xl rounded-xl border border-white/15 bg-black/80 px-5 py-4 text-left text-white shadow-2xl backdrop-blur focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            aria-live="polite"
          >
            <span className="block font-heading text-xl tracking-wide text-accent uppercase">
              {npc.name}
            </span>
            <span className="mt-1 block min-h-[3.5rem] text-base leading-relaxed sm:text-lg">
              {line.slice(0, shown)}
              <span className="sr-only">{line.slice(shown)}</span>
            </span>
            <span className="mt-2 block text-right text-xs text-white/55">
              {typing ? '' : `${touch ? 'Tap' : 'E'} — ${isLast ? 'close' : 'next'}`}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
