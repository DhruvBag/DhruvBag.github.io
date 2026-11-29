import { useEffect, useRef, useState } from 'react';
import { assetExists } from '../data/assets';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { overallProgress, selectLoadReady, useLoadStore } from '../store/useLoadStore';
import { SIMPLE_PATH } from '../utils/mode';

const TIP_MS = 4500;
const ART_MS = 9000;

/**
 * Full-bleed loading screen over the 3D city. Lives in the main bundle (no three.js, no
 * framer-motion) so it shows instantly while the Game chunk downloads behind it.
 */
export function LoadingScreen() {
  const { profile, loadingScreen, ui } = usePortfolio();
  const entered = useGameStore((s) => s.entered);
  const enter = useGameStore((s) => s.enter);
  const progress = useLoadStore(overallProgress);
  const ready = useLoadStore(selectLoadReady);
  const [tip, setTip] = useState(0);
  const [art, setArt] = useState(0);
  const [failedArt, setFailedArt] = useState<Set<string>>(() => new Set());
  const [gone, setGone] = useState(false);
  const enterBtn = useRef<HTMLButtonElement>(null);

  const tips = loadingScreen.tips;
  const artwork = loadingScreen.artwork.filter((a) => assetExists(a) && !failedArt.has(a));

  useEffect(() => {
    if (tips.length < 2) return;
    const i = window.setInterval(() => setTip((t) => (t + 1) % tips.length), TIP_MS);
    return () => window.clearInterval(i);
  }, [tips.length]);

  useEffect(() => {
    if (artwork.length < 2) return;
    const i = window.setInterval(() => setArt((a) => (a + 1) % artwork.length), ART_MS);
    return () => window.clearInterval(i);
  }, [artwork.length]);

  useEffect(() => {
    if (ready) enterBtn.current?.focus();
  }, [ready]);

  // Let the fade-out finish, then unmount.
  useEffect(() => {
    if (!entered) return;
    const t = window.setTimeout(() => setGone(true), 700);
    return () => window.clearTimeout(t);
  }, [entered]);

  if (gone) return null;
  const pct = Math.round(progress * 100);
  const currentArt = artwork[art % Math.max(1, artwork.length)];

  return (
    <div
      className={`fixed inset-0 z-[60] overflow-hidden bg-bg text-white transition-opacity duration-700 ${
        entered ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      aria-hidden={entered}
    >
      {/* Artwork with a slow Ken Burns pan; a gradient stands in when images are missing. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,var(--theme-primary)_0%,transparent_55%),radial-gradient(ellipse_at_80%_80%,var(--theme-secondary)_0%,transparent_50%),linear-gradient(160deg,#2a1240,#0b0b14)] opacity-70" />
      {currentArt && (
        <img
          key={currentArt}
          src={currentArt}
          alt=""
          className="kenburns absolute inset-0 h-full w-full object-cover"
          onError={() => setFailedArt((s) => new Set(s).add(currentArt))}
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/10" />

      <div className="relative flex h-full flex-col justify-end p-6 pb-10 sm:p-12 sm:pb-14">
        <h1 className="font-heading text-6xl leading-[0.9] tracking-wide uppercase drop-shadow-[0_4px_0_rgba(0,0,0,0.6)] sm:text-8xl">
          {profile.name}
        </h1>
        {profile.title && <p className="mt-3 max-w-xl text-lg text-white/85">{profile.title}</p>}

        <div className="mt-8 max-w-xl">
          {ready ? (
            <div className="flex flex-wrap gap-3">
              <button
                ref={enterBtn}
                type="button"
                onClick={enter}
                className="rounded-md bg-primary px-6 py-3 font-heading text-2xl tracking-wide text-black uppercase shadow-lg hover:brightness-110 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Enter the City
              </button>
              <a
                href={SIMPLE_PATH}
                className="rounded-md border border-white/40 bg-black/30 px-5 py-3 text-base font-semibold text-white backdrop-blur hover:bg-white/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                {ui.recruiterModeLabel}
              </a>
            </div>
          ) : (
            <>
              <div
                className="h-2 overflow-hidden rounded-full bg-white/15"
                role="progressbar"
                aria-label="Loading the city"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={pct}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width] duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="mt-2 flex justify-between text-xs text-white/60">
                <span>Loading the city…</span>
                <span className="tabular-nums">{pct}%</span>
              </div>
              <a
                href={SIMPLE_PATH}
                className="mt-4 inline-block text-sm text-white/80 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              >
                {ui.recruiterModeLabel}
              </a>
            </>
          )}
        </div>

        {tips.length > 0 && (
          <p key={tip} className="fade-in mt-8 text-sm text-white/75" aria-live="polite">
            {tips[tip % tips.length]}
          </p>
        )}
      </div>
    </div>
  );
}
