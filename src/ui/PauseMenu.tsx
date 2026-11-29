import { useState } from 'react';
import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore, type Overlay } from '../store/useGameStore';
import { OverlayShell } from './OverlayShell';
import { Settings } from './Settings';
import { SIMPLE_PATH } from '../utils/mode';

type Pane = 'overview' | 'settings';

const item =
  'w-full rounded-md px-4 py-2.5 text-left font-heading text-2xl tracking-wide uppercase transition-colors focus-visible:outline-2 focus-visible:outline-white';

/** Esc menu: resume, jump to other screens, settings, and progress reset. */
export default function PauseMenu() {
  const data = usePortfolio();
  const missions = getMissions(data);
  const completed = useGameStore((s) => s.completedMissions);
  const setOverlay = useGameStore((s) => s.setOverlay);
  const resetProgress = useGameStore((s) => s.resetProgress);
  const [pane, setPane] = useState<Pane>('overview');
  const [confirmReset, setConfirmReset] = useState(false);
  const done = missions.filter((m) => completed.includes(m.id)).length;

  const go = (o: Overlay) => () => setOverlay(o);
  const menu: Array<{ label: string; onClick: () => void; active?: boolean }> = [
    { label: 'Resume', onClick: go('none') },
    { label: 'Map', onClick: go('map') },
    { label: 'Stats', onClick: go('stats') },
    { label: 'Settings', onClick: () => setPane('settings'), active: pane === 'settings' },
  ];

  return (
    <OverlayShell title="Paused" onClose={go('none')}>
      <div className="mx-auto grid max-w-4xl gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
        <nav aria-label="Pause menu">
          <ul className="space-y-1">
            {menu.map((m) => (
              <li key={m.label}>
                <button
                  type="button"
                  onClick={m.onClick}
                  className={`${item} ${m.active ? 'bg-white text-black' : 'hover:bg-white/10'}`}
                >
                  {m.label}
                </button>
              </li>
            ))}
            <li>
              <a href={SIMPLE_PATH} className={`${item} block hover:bg-white/10`}>
                {data.ui.recruiterModeLabel}
              </a>
            </li>
          </ul>
        </nav>

        <section className="rounded-xl border border-white/10 bg-white/5 p-5">
          {pane === 'settings' ? (
            <>
              <h3 className="mb-4 font-heading text-2xl tracking-wide uppercase">Settings</h3>
              <Settings />
            </>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
                  Progress
                </p>
                <p className="font-heading text-4xl tracking-wide">
                  <span className="text-accent">{done}</span>/{missions.length} missions
                </p>
              </div>
              {data.ui.controlsHint && (
                <div>
                  <p className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
                    Controls
                  </p>
                  <p className="mt-1 text-sm text-white/80">{data.ui.controlsHint}</p>
                  <p className="mt-1 text-sm text-white/60">Tab stats · Esc pause · drag to look</p>
                </div>
              )}
              <div className="border-t border-white/10 pt-4">
                {confirmReset ? (
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span>Reset all mission progress?</span>
                    <button
                      type="button"
                      className="rounded-md bg-red-500 px-3 py-1.5 font-semibold text-white hover:bg-red-400 focus-visible:outline-2 focus-visible:outline-white"
                      onClick={() => {
                        resetProgress();
                        setConfirmReset(false);
                      }}
                    >
                      Yes, reset
                    </button>
                    <button
                      type="button"
                      className="rounded-md bg-white/10 px-3 py-1.5 hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
                      onClick={() => setConfirmReset(false)}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="text-sm text-white/60 underline-offset-2 hover:text-white hover:underline focus-visible:outline-2 focus-visible:outline-white"
                    onClick={() => setConfirmReset(true)}
                    disabled={done === 0}
                  >
                    Reset progress
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </OverlayShell>
  );
}
