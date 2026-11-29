import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { selectInputLocked, useGameStore } from '../store/useGameStore';
import { virtualInput } from '../utils/input';
import { Icon } from './Icon';
import { vehicleRuntime } from '../vehicles/vehicleRuntime';

const STICK_RADIUS = 55;

function resetVirtualInput() {
  virtualInput.x = 0;
  virtualInput.y = 0;
  virtualInput.jump = false;
}

/** Floating joystick: appears where the thumb lands in the lower-left area. */
function Joystick() {
  const pointer = useRef<number | null>(null);
  const origin = useRef({ x: 0, y: 0 });
  const base = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLDivElement>(null);
  const [used, setUsed] = useState(false);

  const place = (x: number, y: number, kx: number, ky: number, visible: boolean) => {
    if (base.current) {
      base.current.style.transform = `translate(${x - STICK_RADIUS}px, ${y - STICK_RADIUS}px)`;
      base.current.style.opacity = visible ? '1' : '0';
    }
    if (knob.current) knob.current.style.transform = `translate(${kx}px, ${ky}px)`;
  };

  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    if (pointer.current !== null) return;
    pointer.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setUsed(true);
    const rect = e.currentTarget.getBoundingClientRect();
    origin.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    place(origin.current.x, origin.current.y, 0, 0, true);
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointer.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    let dx = e.clientX - rect.left - origin.current.x;
    let dy = e.clientY - rect.top - origin.current.y;
    const len = Math.hypot(dx, dy);
    if (len > STICK_RADIUS) {
      dx = (dx / len) * STICK_RADIUS;
      dy = (dy / len) * STICK_RADIUS;
    }
    virtualInput.x = dx / STICK_RADIUS;
    virtualInput.y = -dy / STICK_RADIUS;
    place(origin.current.x, origin.current.y, dx, dy, true);
  };
  const onUp = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointer.current) return;
    pointer.current = null;
    virtualInput.x = 0;
    virtualInput.y = 0;
    place(origin.current.x, origin.current.y, 0, 0, false);
  };

  return (
    <div
      className="fixed bottom-0 left-0 z-20 h-[45%] w-1/2 touch-none"
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      aria-hidden
    >
      <div
        ref={base}
        className="pointer-events-none absolute top-0 left-0 grid place-items-center rounded-full border-2 border-white/40 bg-black/30 opacity-0 transition-opacity"
        style={{ width: STICK_RADIUS * 2, height: STICK_RADIUS * 2 }}
      >
        <div ref={knob} className="h-12 w-12 rounded-full bg-white/80 shadow-lg" />
      </div>
      {!used && (
        <p className="pointer-events-none absolute bottom-6 left-6 text-xs text-white/50">
          Drag to move
        </p>
      )}
    </div>
  );
}

function RoundButton({
  label,
  children,
  active,
  onPress,
  onRelease,
  className = '',
}: {
  label: string;
  children: ReactNode;
  active?: boolean;
  onPress: () => void;
  onRelease?: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      onPointerDown={(e) => {
        e.preventDefault();
        onPress();
      }}
      onPointerUp={onRelease}
      onPointerCancel={onRelease}
      onPointerLeave={onRelease}
      onClick={(e) => {
        // Keyboard / screen-reader activation (pointer presses already handled).
        if (e.detail === 0) onPress();
      }}
      className={`grid touch-none place-items-center rounded-full border-2 font-bold text-white shadow-lg backdrop-blur select-none ${
        active ? 'border-white bg-primary/80' : 'border-white/40 bg-black/40'
      } ${className}`}
    >
      {children}
    </button>
  );
}

/** Touch controls: joystick (left), jump / run / phone / auto-walk (right), menu (top). */
export function MobileControls() {
  const touch = useGameStore((s) => s.touch);
  const locked = useGameStore(selectInputLocked);
  const waypoint = useGameStore((s) => s.waypoint);
  const autoWalk = useGameStore((s) => s.autoWalk);
  const setAutoWalk = useGameStore((s) => s.setAutoWalk);
  const setOverlay = useGameStore((s) => s.setOverlay);
  const driving = useGameStore((s) => s.drivingVehicleId !== null);
  const [run, setRun] = useState(false);

  useEffect(() => {
    virtualInput.run = run;
  }, [run]);

  // Never leave a stuck stick or jump when an overlay takes over.
  useEffect(() => {
    if (locked) resetVirtualInput();
  }, [locked]);

  useEffect(() => resetVirtualInput, []);

  if (!touch) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => setOverlay('pause')}
        className="fixed top-[6rem] right-4 z-30 grid h-10 w-10 place-items-center rounded-full border border-white/30 bg-black/50 text-white backdrop-blur"
        aria-label="Menu"
      >
        <span aria-hidden className="flex flex-col gap-1">
          <span className="block h-0.5 w-4 bg-white" />
          <span className="block h-0.5 w-4 bg-white" />
          <span className="block h-0.5 w-4 bg-white" />
        </span>
      </button>

      {!locked && (
        <>
          <Joystick />
          <div className="fixed right-4 bottom-6 z-30 grid grid-cols-2 items-end gap-3">
            <RoundButton label="Phone" onPress={() => setOverlay('phone')} className="h-12 w-12">
              <Icon name="phone" size={20} />
            </RoundButton>
            <RoundButton
              label={driving ? 'Handbrake' : 'Jump'}
              onPress={() => (virtualInput.jump = true)}
              onRelease={() => (virtualInput.jump = false)}
              className="h-16 w-16 text-sm"
            >
              {driving ? 'BRAKE' : 'JUMP'}
            </RoundButton>
            {driving ? (
              <RoundButton
                label="Get out of the car"
                onPress={() => (vehicleRuntime.exitRequested = true)}
                className="h-12 w-12 text-[10px]"
              >
                EXIT
              </RoundButton>
            ) : waypoint ? (
              <RoundButton
                label="Auto-walk to waypoint"
                active={autoWalk}
                onPress={() => setAutoWalk(!autoWalk)}
                className="h-12 w-12 text-[10px] leading-tight"
              >
                AUTO
              </RoundButton>
            ) : (
              <span />
            )}
            {driving ? (
              <span />
            ) : (
              <RoundButton
                label="Run"
                active={run}
                onPress={() => setRun((r) => !r)}
                className="h-16 w-16 text-sm"
              >
                RUN
              </RoundButton>
            )}
          </div>
        </>
      )}
    </>
  );
}
