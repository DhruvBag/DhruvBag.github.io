import { useEffect } from 'react';
import { usePortfolio } from '../store/usePortfolioStore';
import { playerRuntime, useGameStore } from '../store/useGameStore';
import { audio } from './AudioManager';

const WALK_STRIDE = 1.35;
const RUN_STRIDE = 2.1;
const RUN_SPEED = 6;

/**
 * Wires the audio manager to the game: unlock on the first gesture, follow the sound
 * settings, city ambience once inside, footsteps by distance walked, mission sting and
 * UI clicks. Mounted with the Game (before "Enter") so the Enter click unlocks audio.
 */
export function AudioSystem() {
  const { sounds } = usePortfolio();

  useEffect(() => {
    audio.configure(sounds);
  }, [sounds]);

  // Browsers only allow audio after a user gesture.
  useEffect(() => {
    const unlock = () => {
      audio.unlock();
      if (useGameStore.getState().entered) audio.startAmbient();
    };
    const opts = { once: true, capture: true } as const;
    window.addEventListener('pointerdown', unlock, opts);
    window.addEventListener('keydown', unlock, opts);
    return () => {
      window.removeEventListener('pointerdown', unlock, opts);
      window.removeEventListener('keydown', unlock, opts);
    };
  }, []);

  useEffect(() => {
    const apply = () => {
      const { sound, volume } = useGameStore.getState().settings;
      audio.setVolume(sound, volume);
    };
    apply();
    return useGameStore.subscribe((s, prev) => {
      if (s.settings !== prev.settings) apply();
      if (s.entered && !prev.entered) audio.startAmbient();
      if (s.missionPassed && s.missionPassed !== prev.missionPassed) audio.play('missionPassed');
    });
  }, []);

  // UI click on any button/link once inside the city.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!useGameStore.getState().entered) return;
      if (e.target instanceof Element && e.target.closest('button, a')) audio.play('click');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);

  // Footsteps: one step per stride of distance covered on the ground.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let travelled = 0;
    let foot = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const { speed, grounded } = playerRuntime;
      const onFoot = useGameStore.getState().drivingVehicleId === null;
      if (onFoot && grounded && speed > 0.6) {
        travelled += speed * dt;
        const stride = speed > RUN_SPEED ? RUN_STRIDE : WALK_STRIDE;
        if (travelled >= stride) {
          travelled = 0;
          audio.play('footstep', foot++);
        }
      } else {
        travelled = WALK_STRIDE * 0.6; // first step comes quickly after starting to move
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => () => audio.dispose(), []);

  return null;
}
