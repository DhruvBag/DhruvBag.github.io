import { useEffect, useRef, useState, type ReactNode } from 'react';
import { assetExists } from '../data/assets';
import { motion, useReducedMotion } from 'framer-motion';
import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { isExternal, safeUrl } from '../utils/url';
import { Icon } from './Icon';
import { Settings } from './Settings';
import { useDialogFocus } from './useDialogFocus';

type Screen = 'home' | 'contacts' | 'settings' | 'camera';

function useClock(): string {
  const fmt = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const [time, setTime] = useState(fmt);
  useEffect(() => {
    const i = window.setInterval(() => setTime(fmt()), 15_000);
    return () => window.clearInterval(i);
  }, []);
  return time;
}

const appBtn =
  'flex flex-col items-center gap-1.5 rounded-xl p-1 text-[11px] font-medium text-white focus-visible:outline-2 focus-visible:outline-white';

function AppIcon({ icon, color }: { icon: string; color: string }) {
  return (
    <span
      className="grid h-14 w-14 place-items-center rounded-2xl shadow-lg"
      style={{ backgroundColor: color }}
    >
      <Icon name={icon} size={26} className="text-white" />
    </span>
  );
}

/** Phone (P / tap ↑): contacts, résumé, map, settings and a selfie camera. */
export default function Phone() {
  const data = usePortfolio();
  const { theme, profile, contact } = data;
  const setOverlay = useGameStore((s) => s.setOverlay);
  const selfie = useGameStore((s) => s.selfie);
  const setSelfie = useGameStore((s) => s.setSelfie);
  const reduce = useReducedMotion();
  const [screen, setScreen] = useState<Screen>('home');
  const panel = useRef<HTMLDivElement>(null);
  const trap = useDialogFocus(panel);
  const time = useClock();
  const resume = assetExists(profile.resumeUrl) ? safeUrl(profile.resumeUrl) : null;

  // Leaving the phone always leaves selfie mode.
  useEffect(() => () => setSelfie(false), [setSelfie]);

  const back = (
    <button
      type="button"
      onClick={() => {
        setScreen('home');
        setSelfie(false);
      }}
      className="mb-3 flex items-center gap-1 text-sm text-white/70 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
    >
      ‹ Back
    </button>
  );

  let content: ReactNode;
  if (screen === 'contacts') {
    content = (
      <>
        {back}
        <h3 className="mb-2 text-lg font-bold">Contacts</h3>
        <ul className="space-y-1.5">
          {contact.map((c) => {
            const href = safeUrl(c.url);
            if (!href) return null;
            return (
              <li key={c.id}>
                <a
                  href={href}
                  target={isExternal(href) ? '_blank' : undefined}
                  rel={isExternal(href) ? 'noopener noreferrer' : undefined}
                  className="flex items-center gap-3 rounded-lg bg-white/10 px-3 py-2.5 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
                >
                  <Icon name={c.icon} size={18} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{c.label}</span>
                    <span className="block truncate text-xs text-white/60">{c.value}</span>
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </>
    );
  } else if (screen === 'settings') {
    content = (
      <>
        {back}
        <h3 className="mb-3 text-lg font-bold">Settings</h3>
        <Settings compact />
      </>
    );
  } else if (screen === 'camera') {
    content = (
      <>
        {back}
        <h3 className="mb-2 text-lg font-bold">Camera</h3>
        <p className="mb-4 text-sm text-white/70">
          Selfie mode turns the camera around to face {profile.name.split(' ')[0]}.
        </p>
        <button
          type="button"
          role="switch"
          aria-checked={selfie}
          onClick={() => setSelfie(!selfie)}
          className="w-full rounded-lg bg-primary px-3 py-2.5 font-semibold text-black hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          {selfie ? 'Exit selfie' : 'Take a selfie'}
        </button>
      </>
    );
  } else {
    content = (
      <div className="grid grid-cols-3 gap-y-5 pt-2">
        {contact.length > 0 && (
          <button type="button" className={appBtn} onClick={() => setScreen('contacts')}>
            <AppIcon icon="phone" color="#34c759" />
            Contacts
          </button>
        )}
        {resume && (
          <a href={resume} target="_blank" rel="noopener noreferrer" className={appBtn}>
            <AppIcon icon="file" color="#ff9f0a" />
            Résumé
          </a>
        )}
        <button type="button" className={appBtn} onClick={() => setOverlay('map')}>
          <AppIcon icon="map-pin" color="#0a84ff" />
          Map
        </button>
        <button type="button" className={appBtn} onClick={() => setScreen('settings')}>
          <AppIcon icon="circle" color="#636366" />
          Settings
        </button>
        <button type="button" className={appBtn} onClick={() => setScreen('camera')}>
          <AppIcon icon="star" color="#bf5af2" />
          Camera
        </button>
      </div>
    );
  }

  return (
    <motion.div
      ref={panel}
      role="dialog"
      aria-modal="true"
      aria-label="Phone"
      onKeyDown={trap}
      className="fixed right-3 bottom-3 z-40 w-[min(300px,calc(100vw-24px))] sm:right-8 sm:bottom-8"
      initial={reduce ? { opacity: 0 } : { y: '110%' }}
      animate={reduce ? { opacity: 1 } : { y: 0 }}
      exit={reduce ? { opacity: 0 } : { y: '110%' }}
      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
    >
      <div className="rounded-[2.2rem] border-4 border-[#1c1c22] bg-[#1c1c22] p-1.5 shadow-2xl">
        <div
          className="relative flex h-[min(540px,70dvh)] flex-col overflow-hidden rounded-[1.7rem] text-white"
          style={{
            background: `linear-gradient(160deg, ${theme.primary}cc, #1a1030 55%, ${theme.secondary}99)`,
          }}
        >
          <div className="flex items-center justify-between px-5 pt-3 pb-2 text-xs font-semibold">
            <span>{time}</span>
            <span className="h-5 w-20 rounded-full bg-black" aria-hidden />
            <button
              type="button"
              onClick={() => setOverlay('none')}
              className="rounded px-1 text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
              aria-label="Put phone away"
            >
              <Icon name="close" size={14} />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-black/25 px-4 pt-3 pb-4 backdrop-blur-sm">
            {content}
          </div>
          <div className="flex justify-center pb-2" aria-hidden>
            <span className="h-1 w-28 rounded-full bg-white/60" />
          </div>
        </div>
      </div>
    </motion.div>
  );
}
