/**
 * Global keyboard input. One listener set for the whole app; game code polls `isDown`
 * each frame, UI code subscribes to discrete presses with `onKeyPress`.
 * Mobile controls (Phase 4) write into `virtualInput`.
 */

const down = new Set<string>();
type PressHandler = (e: KeyboardEvent) => void;
const downAt = new Map<string, number>();
const pressHandlers = new Map<string, Set<PressHandler>>();
type ReleaseHandler = (e: KeyboardEvent, heldMs: number) => void;
const releaseHandlers = new Map<string, Set<ReleaseHandler>>();

export const virtualInput = {
  /** Joystick axes in [-1, 1]; y > 0 means forward. */
  x: 0,
  y: 0,
  run: false,
  jump: false,
};

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
}

let installed = false;

export function installInput(): () => void {
  if (installed) return () => undefined;
  installed = true;

  const onDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return;
    // Arrow keys and Space would scroll the page; we never scroll in game mode.
    // Leave focused buttons/links alone so Space/Enter still activate them.
    const onControl =
      e.target instanceof HTMLElement && e.target.closest('button, a, [role="button"]');
    if (!onControl && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
    const wasDown = down.has(e.code);
    down.add(e.code);
    if (!wasDown) {
      downAt.set(e.code, performance.now());
      pressHandlers.get(e.code)?.forEach((h) => h(e));
    }
  };
  const onUp = (e: KeyboardEvent) => {
    const wasDown = down.delete(e.code);
    const held = performance.now() - (downAt.get(e.code) ?? performance.now());
    downAt.delete(e.code);
    if (wasDown && !isTypingTarget(e.target))
      releaseHandlers.get(e.code)?.forEach((h) => h(e, held));
  };
  const onBlur = () => {
    down.clear();
    downAt.clear();
  };

  window.addEventListener('keydown', onDown);
  window.addEventListener('keyup', onUp);
  window.addEventListener('blur', onBlur);
  return () => {
    window.removeEventListener('keydown', onDown);
    window.removeEventListener('keyup', onUp);
    window.removeEventListener('blur', onBlur);
    down.clear();
    installed = false;
  };
}

export function isDown(...codes: string[]): boolean {
  return codes.some((c) => down.has(c));
}

/** Subscribe to key release; the handler gets how long the key was held. */
export function onKeyRelease(code: string, handler: ReleaseHandler): () => void {
  let set = releaseHandlers.get(code);
  if (!set) {
    set = new Set();
    releaseHandlers.set(code, set);
  }
  set.add(handler);
  return () => set.delete(handler);
}

/** Subscribe to the first keydown of a key (auto-repeat ignored). Returns an unsubscribe fn. */
export function onKeyPress(code: string, handler: PressHandler): () => void {
  let set = pressHandlers.get(code);
  if (!set) {
    set = new Set();
    pressHandlers.set(code, set);
  }
  set.add(handler);
  return () => set.delete(handler);
}

export interface MoveInput {
  /** Strafe, -1 (left) to 1 (right). */
  x: number;
  /** Forward, -1 (back) to 1 (forward). */
  y: number;
  run: boolean;
  jump: boolean;
}

export function readMoveInput(): MoveInput {
  let x = (isDown('KeyD', 'ArrowRight') ? 1 : 0) - (isDown('KeyA', 'ArrowLeft') ? 1 : 0);
  // ArrowUp also walks forward; the phone treats a short ArrowUp tap as "open" (Phase 3).
  let y = (isDown('KeyW', 'ArrowUp') ? 1 : 0) - (isDown('KeyS', 'ArrowDown') ? 1 : 0);
  x += virtualInput.x;
  y += virtualInput.y;
  const len = Math.hypot(x, y);
  if (len > 1) {
    x /= len;
    y /= len;
  }
  return {
    x,
    y,
    run: isDown('ShiftLeft', 'ShiftRight') || virtualInput.run,
    jump: isDown('Space') || virtualInput.jump,
  };
}
