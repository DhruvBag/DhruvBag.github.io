import type { AnimationClip } from 'three';

export type AnimState = 'idle' | 'walk' | 'run' | 'jump';

/** Clip-name patterns, so Mixamo ("mixamo.com|Walking"), Quaternius ("Walk") etc. all match. */
const PATTERNS: Record<AnimState, RegExp> = {
  idle: /idle|stand|breath/i,
  walk: /walk/i,
  run: /run|sprint|jog/i,
  jump: /jump|fall|air/i,
};

/** Map our animation states to the model's clip names (missing ones fall back sensibly). */
export function matchClips(clips: AnimationClip[]): Partial<Record<AnimState, string>> {
  const out: Partial<Record<AnimState, string>> = {};
  for (const state of Object.keys(PATTERNS) as AnimState[]) {
    const hit = clips.find((c) => PATTERNS[state].test(c.name));
    if (hit) out[state] = hit.name;
  }
  if (!out.run && out.walk) out.run = out.walk;
  if (!out.walk && out.run) out.walk = out.run;
  if (!out.idle) out.idle = clips[0]?.name;
  return out;
}

/** Which state to play for the current movement. */
export function pickState(speed: number, grounded: boolean, runThreshold: number): AnimState {
  if (!grounded) return 'jump';
  if (speed > runThreshold) return 'run';
  if (speed > 0.4) return 'walk';
  return 'idle';
}

export const CROSSFADE_SECONDS = 0.25;
