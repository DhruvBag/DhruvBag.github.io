import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getMissions } from '../data/missions';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime, selectInputLocked, useGameStore } from '../store/useGameStore';
import { DistrictTitle } from './DistrictTitle';
import { MissionPassed } from './MissionPassed';
import { Minimap } from './Minimap';
import { Toasts } from './Toasts';
import { Fader } from './Fader';
import { MobileControls } from './MobileControls';
import { useHotkeys } from './useHotkeys';
import { GpsSystem } from '../nav/GpsSystem';
import { DialogueBox } from './DialogueBox';
import { RadioSystem, RadioToast } from '../audio/Radio';
import { vehicleRuntime } from '../vehicles/vehicleRuntime';

// Overlays are code-split: each downloads the first time it is opened.
const MissionCard = lazy(() => import('./MissionCard'));
const FullMap = lazy(() => import('./FullMap'));
const StatsScreen = lazy(() => import('./StatsScreen'));
const PauseMenu = lazy(() => import('./PauseMenu'));
const Phone = lazy(() => import('./Phone'));

const HINT_MS = 9000;

/** All HTML overlays drawn over the canvas. */
export function HUD() {
  useHotkeys();
  return (
    <>
      <GpsSystem />
      <RadioSystem />
      <Minimap />
      <Toasts />
      <MissionProgress />
      <MuteButton />
      <Speedometer />
      <RadioToast />
      <InteractPrompt />
      <DialogueBox />
      <ControlsHint />
      <DistrictTitle />
      <MissionPassed />
      <MissionOverlay />
      <ScreenOverlay />
      <MobileControls />
      <Fader />
    </>
  );
}

function MissionProgress() {
  const data = usePortfolio();
  const missions = getMissions(data);
  const completed = useGameStore((s) => s.completedMissions);
  const collected = useGameStore((s) => s.collected);
  const totalItems = data.collectibles.length;
  const gotItems = data.collectibles.filter((c) => collected.includes(c.id)).length;
  const done = missions.filter((m) => completed.includes(m.id)).length;
  const total = missions.length;
  if (total === 0) return null;
  const pct = (done / total) * 100;
  return (
    <div
      className="pointer-events-none fixed top-4 right-4 z-20 w-40 text-right sm:top-6 sm:right-6"
      aria-label={`Missions completed: ${done} of ${total}`}
      role="status"
    >
      <p className="font-heading text-2xl tracking-wide uppercase drop-shadow-[0_2px_0_rgba(0,0,0,0.9)]">
        Missions <span className="text-accent">{done}</span>/{total}
      </p>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/50">
        <div
          className="h-full bg-accent transition-[width] duration-500"
          style={{ width: `${pct}%` }}
        />
      </div>
      {totalItems > 0 && (
        <p className="mt-1.5 text-xs font-semibold tracking-wide text-white/85 uppercase drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
          Collectibles <span className="text-accent">{gotItems}</span>/{totalItems}
        </p>
      )}
    </div>
  );
}

/** km/h readout while driving, plus the exit hint. */
function Speedometer() {
  const driving = useGameStore((s) => s.drivingVehicleId !== null);
  const touch = useGameStore((s) => s.touch);
  const value = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!driving) return;
    let raf = 0;
    const tick = () => {
      if (value.current)
        value.current.textContent = String(Math.round(Math.abs(vehicleRuntime.speed) * 3.6));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [driving]);
  if (!driving) return null;
  return (
    <div
      className={`pointer-events-none fixed z-20 text-right ${touch ? 'top-[8.5rem] left-4 text-left' : 'right-6 bottom-40 sm:right-8'}`}
      aria-hidden
    >
      <p className="font-heading text-5xl leading-none tracking-wide drop-shadow-[0_3px_0_rgba(0,0,0,0.9)]">
        <span ref={value}>0</span>
        <span className="ml-1 text-xl text-white/70">km/h</span>
      </p>
      {!touch && <p className="mt-1 text-xs text-white/70">E exit · Space handbrake · Q/R radio</p>}
    </div>
  );
}

/** Always-visible global mute (mirrors Settings → Sound). */
function MuteButton() {
  const sound = useGameStore((s) => s.settings.sound);
  const update = useGameStore((s) => s.updateSettings);
  return (
    <button
      type="button"
      onClick={() => update({ sound: !sound })}
      aria-pressed={!sound}
      aria-label={sound ? 'Mute sound' : 'Unmute sound'}
      className="fixed top-4 right-48 z-20 grid h-9 w-9 place-items-center rounded-full border border-white/25 bg-black/50 text-white backdrop-blur hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-white sm:top-6 sm:right-52"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M4 9h4l5-4v14l-5-4H4z" />
        {sound ? (
          <path d="M16.5 8.5a5 5 0 0 1 0 7 M19 6a8.5 8.5 0 0 1 0 12" />
        ) : (
          <path d="M17 9l5 6 M22 9l-5 6" />
        )}
      </svg>
    </button>
  );
}

function InteractPrompt() {
  const nearby = useGameStore((s) => s.nearby);
  const done = useGameStore((s) => (s.nearby ? s.completedMissions.includes(s.nearby.id) : false));
  const locked = useGameStore(selectInputLocked);
  const openMission = useGameStore((s) => s.openMission);
  const openDialogue = useGameStore((s) => s.openDialogue);
  const touch = useGameStore((s) => s.touch);
  const show = nearby && !locked;
  const enterVehicle = useGameStore((s) => s.enterVehicle);
  const verb =
    nearby?.kind === 'npc'
      ? 'Talk to '
      : nearby?.kind === 'vehicle'
        ? 'Get in '
        : done
          ? 'View '
          : 'Start ';
  return (
    <div
      className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center ${touch ? 'bottom-8' : 'bottom-28'}`}
    >
      <AnimatePresence>
        {show && (
          <motion.button
            key={nearby.id}
            type="button"
            onClick={() =>
              nearby.kind === 'mission'
                ? openMission(nearby.id)
                : nearby.kind === 'npc'
                  ? openDialogue(nearby.id)
                  : enterVehicle(nearby.id)
            }
            className="pointer-events-auto flex items-center gap-3 rounded-lg bg-black/70 px-4 py-2.5 text-white shadow-lg backdrop-blur focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          >
            <kbd className="grid h-7 min-w-7 place-items-center rounded bg-white px-1 font-sans text-sm font-bold text-black">
              {touch ? 'Tap' : 'E'}
            </kbd>
            <span className="text-sm">
              <span className="text-white/60">{verb}</span>
              <span className="font-semibold">{nearby.label}</span>
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

function ControlsHint() {
  const { ui } = usePortfolio();
  // The hint text describes keyboard controls, so touch devices don't get it.
  const touch = useGameStore((s) => s.touch);
  const [visible, setVisible] = useState(Boolean(ui.controlsHint) && !touch);

  useEffect(() => {
    if (!visible) return;
    // Hide after a while, or a couple of seconds after the player starts exploring.
    const start = performance.now();
    let movedAt = 0;
    const i = window.setInterval(() => {
      const now = performance.now();
      if (!movedAt && playerRuntime.speed > 2) movedAt = now;
      if (now - start > HINT_MS || (movedAt && now - movedAt > 2500)) setVisible(false);
    }, 250);
    return () => window.clearInterval(i);
  }, [visible]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-10 flex justify-center px-4">
      <AnimatePresence>
        {visible && (
          <motion.p
            className="rounded-full bg-black/55 px-4 py-1.5 text-center text-xs text-white/85 backdrop-blur"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
          >
            {ui.controlsHint}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function MissionOverlay() {
  const missions = getMissions(usePortfolio());
  const activeId = useGameStore((s) => s.activeMissionId);
  const closeMission = useGameStore((s) => s.closeMission);
  const onClose = useCallback(() => closeMission(), [closeMission]);
  const mission = activeId ? missions.find((m) => m.id === activeId) : undefined;

  return (
    <Suspense fallback={null}>
      <AnimatePresence>
        {mission && <MissionCard key={mission.id} mission={mission} onClose={onClose} />}
      </AnimatePresence>
    </Suspense>
  );
}

function ScreenOverlay() {
  const overlay = useGameStore((s) => s.overlay);
  return (
    <Suspense fallback={null}>
      <AnimatePresence>
        {overlay === 'map' && <FullMap key="map" />}
        {overlay === 'stats' && <StatsScreen key="stats" />}
        {overlay === 'pause' && <PauseMenu key="pause" />}
        {overlay === 'phone' && <Phone key="phone" />}
      </AnimatePresence>
    </Suspense>
  );
}
