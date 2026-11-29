import { lazy, Suspense, useEffect } from 'react';
import { usePortfolioStore } from './store/usePortfolioStore';
import { useGameStore } from './store/useGameStore';
import { ContentError } from './ui/ContentError';
import { applyTheme } from './ui/applyTheme';
import { installInput } from './utils/input';
import { resolveMode } from './utils/mode';
import { LoadingScreen } from './ui/LoadingScreen';

// Both experiences are code-split: /simple never downloads the 3D chunk.
// The mode is known before portfolio.json arrives, so start that chunk's download right
// away, in parallel with the JSON fetch, instead of waiting for it.
const initialMode = resolveMode();
const loadGame = () => import('./Game');
const loadRecruiter = () => import('./recruiter/RecruiterMode');
const gameChunk = initialMode.kind === '3d' ? loadGame() : null;
const recruiterChunk = initialMode.kind === 'simple' ? loadRecruiter() : null;
const Game = lazy(() => gameChunk ?? loadGame());
const RecruiterMode = lazy(() => recruiterChunk ?? loadRecruiter());

function Splash({ label }: { label: string }) {
  return (
    <div
      className="flex min-h-dvh items-center justify-center bg-bg text-fg"
      role="status"
      aria-live="polite"
    >
      <p className="font-heading text-3xl tracking-wide uppercase">{label}</p>
    </div>
  );
}

export default function App() {
  const state = usePortfolioStore((s) => s.state);
  const load = usePortfolioStore((s) => s.load);
  const mode = initialMode;

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => (mode.kind === '3d' ? installInput() : undefined), [mode.kind]);

  useEffect(() => {
    if (state.status !== 'ready') return;
    applyTheme(state.data);
    const d = state.data.settings;
    useGameStore.getState().initSettings({
      quality: d.defaultQuality,
      sound: d.enableSound,
      volume: d.defaultVolume,
      minimapRotate: true,
    });
  }, [state]);

  if (state.status === 'error') {
    return (
      <ContentError
        title={state.error.title}
        issues={state.error.issues}
        onRetry={() => void load()}
      />
    );
  }
  if (state.status !== 'ready') return <Splash label="Loading…" />;

  if (mode.kind === 'simple') {
    return (
      <Suspense fallback={<Splash label="Loading…" />}>
        <RecruiterMode reason={mode.reason} />
      </Suspense>
    );
  }

  return (
    <>
      <Suspense fallback={null}>
        <Game />
      </Suspense>
      <LoadingScreen />
    </>
  );
}
