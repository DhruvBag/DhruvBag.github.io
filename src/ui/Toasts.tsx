import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGameStore, type Toast } from '../store/useGameStore';

const TOAST_MS = 3200;

function ToastItem({ toast }: { toast: Toast }) {
  const dismiss = useGameStore((s) => s.dismissToast);
  useEffect(() => {
    const t = window.setTimeout(() => dismiss(toast.id), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast.id, dismiss]);
  return (
    <motion.li
      layout
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -16 }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className="w-72 max-w-[calc(100vw-2rem)] rounded-md border-l-4 border-accent bg-black/75 px-3 py-2 text-white shadow-lg backdrop-blur"
    >
      <p className="text-sm font-semibold">{toast.title}</p>
      {toast.body && <p className="text-xs text-white/75">{toast.body}</p>}
    </motion.li>
  );
}

/** Short help-box notifications (top-left, GTA style). */
export function Toasts() {
  const toasts = useGameStore((s) => s.toasts);
  const touch = useGameStore((s) => s.touch);
  return (
    <ul
      className={`pointer-events-none fixed z-30 space-y-2 ${
        touch ? 'inset-x-0 top-36 flex flex-col items-center' : 'top-4 left-4 sm:top-6 sm:left-6'
      }`}
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} />
        ))}
      </AnimatePresence>
    </ul>
  );
}
