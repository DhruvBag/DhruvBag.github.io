import { useEffect, useRef } from 'react';
import { selectInputLocked, useGameStore } from '../store/useGameStore';
import { usePortfolio } from '../store/usePortfolioStore';
import { cycleStation, playableStations } from '../audio/stations';
import { isDown, onKeyPress, onKeyRelease } from '../utils/input';

const PHONE_TAP_MS = 180;
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowLeft', 'ArrowRight', 'ArrowDown'];

/**
 * One place that decides what each global key does, given what's open.
 * Esc: close mission → close overlay → leave selfie → pause.
 * M map · Tab stats · P / tap ↑ phone (holding ↑ walks forward) · Q / R radio.
 */
export function useHotkeys() {
  const { radio } = usePortfolio();
  const stationCountRef = useRef(0);
  stationCountRef.current = playableStations(radio).length;

  useEffect(() => {
    const stationCount = () => stationCountRef.current;
    const store = useGameStore.getState;
    /** Hotkeys do nothing until the visitor has entered the city. */
    const get = () => {
      const s = store();
      return s.entered ? s : null;
    };

    const togglePhone = () => {
      const s = get();
      if (!s || s.activeMissionId || s.travelTo) return;
      if (s.overlay === 'none' || s.overlay === 'phone') s.toggleOverlay('phone');
    };

    const cycleRadio = (dir: 1 | -1) => {
      const s = get();
      if (!s || selectInputLocked(s)) return;
      const count = stationCount();
      if (count === 0) {
        s.pushToast({
          title: 'Radio',
          body: 'No stations — add tracks to portfolio.json → radio.',
        });
        return;
      }
      s.setRadioStation(cycleStation(s.radioStation, count, dir));
    };

    const offs = [
      onKeyPress('Escape', () => {
        const s = get();
        if (!s) return;
        if (s.dialogue) s.closeDialogue();
        else if (s.activeMissionId) s.closeMission();
        else if (s.overlay !== 'none') s.setOverlay('none');
        else if (s.selfie) s.setSelfie(false);
        else s.setOverlay('pause');
      }),
      onKeyPress('KeyM', () => {
        const s = get();
        if (!s || s.activeMissionId || s.travelTo) return;
        if (s.overlay === 'map') s.setOverlay('none');
        else if (s.overlay === 'none' || s.overlay === 'phone') s.setOverlay('map');
      }),
      onKeyPress('Tab', (e) => {
        const s = get();
        if (!s || s.activeMissionId || s.travelTo) return; // let the card's focus trap handle Tab
        if (s.overlay === 'none' || s.overlay === 'stats') {
          e.preventDefault();
          s.toggleOverlay('stats');
        }
      }),
      onKeyPress('KeyP', togglePhone),
      onKeyPress('KeyQ', () => cycleRadio(-1)),
      onKeyPress('KeyR', () => cycleRadio(1)),
      onKeyRelease('ArrowUp', (_e, held) => {
        if (held < PHONE_TAP_MS && !isDown(...MOVE_KEYS)) togglePhone();
      }),
    ];
    return () => offs.forEach((off) => off());
  }, []);
}
