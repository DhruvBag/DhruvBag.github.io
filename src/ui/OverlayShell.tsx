import { useRef, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Icon } from './Icon';
import { useDialogFocus } from './useDialogFocus';

interface Props {
  title: string;
  /** Key hint shown next to the close button, e.g. "M". */
  hotkey?: string;
  onClose: () => void;
  children: ReactNode;
  className?: string;
}

/** Full-screen modal frame used by the map, stats and pause screens. */
export function OverlayShell({ title, hotkey, onClose, children, className = '' }: Props) {
  const reduce = useReducedMotion();
  const panel = useRef<HTMLDivElement>(null);
  const trap = useDialogFocus(panel);
  const titleId = `overlay-${title.toLowerCase().replace(/\W+/g, '-')}`;

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onKeyDown={trap}
      className={`fixed inset-0 z-40 flex flex-col bg-[#0b0b14]/90 text-white backdrop-blur-md ${className}`}
      initial={{ opacity: 0, scale: reduce ? 1 : 1.03 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: reduce ? 1 : 1.02 }}
      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
    >
      <header className="flex shrink-0 items-center justify-between px-4 pt-4 sm:px-8 sm:pt-6">
        <h2 id={titleId} className="font-heading text-4xl tracking-wide uppercase sm:text-5xl">
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 text-sm hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          aria-label={`Close ${title}`}
        >
          <Icon name="close" size={16} />
          <kbd className="hidden font-sans text-xs text-white/60 sm:inline">
            {hotkey ? `${hotkey} / Esc` : 'Esc'}
          </kbd>
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6 sm:px-8">{children}</div>
    </motion.div>
  );
}
