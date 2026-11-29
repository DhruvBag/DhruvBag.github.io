import { useEffect, useRef, useState } from 'react';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime, useGameStore } from '../store/useGameStore';
import { onKeyPress } from '../utils/input';
import { districtAt } from '../utils/coords';
import { gpsRuntime } from '../nav/gpsRuntime';
import { audio } from '../audio/AudioManager';
import { vehicleRuntime } from '../vehicles/vehicleRuntime';
import { useCityLayout } from '../world/useCityLayout';

const fmt = (n: number) => (Math.round(n * 10) / 10).toFixed(1);

/**
 * Dev-only overlay (toggle with the backtick key) showing the player's position, so content
 * editors can pick coordinates for portfolio.json. Rendered only when import.meta.env.DEV.
 */
export function DebugOverlay() {
  const open = useGameStore((s) => s.debugOpen);
  const toggle = useGameStore((s) => s.toggleDebug);
  const { districts } = usePortfolio();
  const layout = useCityLayout();
  const posRef = useRef<HTMLSpanElement>(null);
  const extraRef = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => onKeyPress('Backquote', () => toggle()), [toggle]);

  // Console handle for manual testing, e.g. `__game.useGameStore.getState().teleport([0,0,-60])`.
  useEffect(() => {
    const w = window as unknown as Record<string, unknown>;
    w.__game = { useGameStore, playerRuntime, gpsRuntime, layout, audio, vehicleRuntime };
    return () => {
      delete w.__game;
    };
  }, [layout]);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let frames = 0;
    let last = performance.now();
    let fps = 0;
    const tick = (now: number) => {
      frames++;
      if (now - last >= 500) {
        fps = (frames * 1000) / (now - last);
        frames = 0;
        last = now;
      }
      const p = playerRuntime.position;
      if (posRef.current) posRef.current.textContent = `[${fmt(p[0])}, ${fmt(p[1])}, ${fmt(p[2])}]`;
      if (extraRef.current) {
        const d = districtAt(p, districts);
        extraRef.current.textContent =
          `district: ${d?.id ?? '—'}  ·  speed: ${playerRuntime.speed.toFixed(1)}  ·  ` +
          `grounded: ${playerRuntime.grounded ? 'yes' : 'no'}  ·  ${Math.round(fps)} fps`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open, districts]);

  if (!open) return null;

  const copy = async () => {
    const p = playerRuntime.position;
    const text = `[${Math.round(p[0])}, 0, ${Math.round(p[2])}]`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard can be blocked (insecure context / permissions); the value is visible anyway.
    }
  };

  return (
    <div className="pointer-events-auto fixed top-3 left-3 z-50 rounded-md bg-black/75 px-3 py-2 font-mono text-xs text-white shadow-lg">
      <div className="mb-1 text-[10px] tracking-widest text-white/50 uppercase">
        debug · press ` to hide
      </div>
      <div className="flex items-center gap-2">
        <span>pos</span>
        <span ref={posRef} className="text-secondary" />
        <button
          type="button"
          onClick={copy}
          className="rounded bg-white/10 px-1.5 py-0.5 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-secondary"
        >
          {copied ? 'copied' : 'copy'}
        </button>
      </div>
      <div ref={extraRef} className="mt-1 text-white/70" />
    </div>
  );
}
