import { useEffect, useRef } from 'react';
import { selectInputLocked, useGameStore } from '../store/useGameStore';
import { usePortfolio } from '../store/usePortfolioStore';
import { cycleStation, playableStations } from '../audio/stations';
import { onKeyPress } from '../utils/input';

/**
 * One place that decides what each global key does, given what's open.
 * Esc: close mission → close overlay → leave selfie → pause.
 * N map · Tab stats · M / P phone · Q / R radio. The arrow keys only ever move (↑ used to
 * open the phone on a short tap, which fired while feathering the throttle in the car).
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
      if (!s || s.activeMissionId || s.travelTo || s.dialogue) return;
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
      onKeyPress('KeyN', () => {
        const s = get();
        if (!s || s.activeMissionId || s.travelTo || s.dialogue) return;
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
      onKeyPress('KeyM', togglePhone),
      onKeyPress('KeyP', togglePhone),
      onKeyPress('KeyQ', () => cycleRadio(-1)),
      onKeyPress('KeyR', () => cycleRadio(1)),
    ];
    return () => offs.forEach((off) => off());
  }, []);
}
