import { useRef } from 'react';
import { assetExists } from '../data/assets';
import { motion, useReducedMotion } from 'framer-motion';
import type { Mission } from '../data/missions';
import type { Portfolio } from '../data/schema';
import { usePortfolio } from '../store/usePortfolioStore';
import { formatRange } from '../utils/format';
import { useDialogFocus } from './useDialogFocus';
import { Icon } from './Icon';
import {
  Highlights,
  LinkButton,
  MediaGallery,
  SafeImage,
  Section,
  SkillBar,
  TechChips,
} from './parts';

interface Props {
  mission: Mission;
  onClose: () => void;
}

const KIND_LABEL: Record<Mission['kind'], string> = {
  education: 'Education',
  experience: 'Experience',
  project: 'Project',
  skills: 'Skills',
  contact: 'Contact',
};

/** Large overlay with a mission's content. Pauses player input while open; Esc closes (see useHotkeys). */
export default function MissionCard({ mission, onClose }: Props) {
  const data = usePortfolio();
  const reduce = useReducedMotion();
  const closeBtn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const color = mission.district.themeColor;
  const titleId = `mission-title-${mission.id}`;

  const trapFocus = useDialogFocus(panel, closeBtn);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6">
      <motion.div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        aria-hidden
      />
      <motion.div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={trapFocus}
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#11111d]/95 text-white shadow-2xl"
        initial={reduce ? { opacity: 0 } : { opacity: 0, x: 80, scale: 0.97 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, x: 0, scale: 1 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, x: 60, scale: 0.98 }}
        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
      >
        <div className="h-1.5 shrink-0" style={{ backgroundColor: color }} />
        <header className="flex shrink-0 items-start gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.25em] uppercase" style={{ color }}>
              {KIND_LABEL[mission.kind]}
              {mission.title !== mission.district.name && ` · ${mission.district.name}`}
            </p>
            <h2
              id={titleId}
              className="mt-1 font-heading text-4xl leading-none tracking-wide uppercase sm:text-5xl"
            >
              {mission.title}
            </h2>
            {mission.subtitle && <p className="mt-2 text-white/75">{mission.subtitle}</p>}
          </div>
          <button
            ref={closeBtn}
            type="button"
            onClick={onClose}
            className="flex shrink-0 items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1.5 text-sm hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            aria-label="Close mission"
          >
            <Icon name="close" size={16} />
            <kbd className="hidden font-sans text-xs text-white/60 sm:inline">Esc</kbd>
          </button>
        </header>

        <div className="mt-4 min-h-0 flex-1 space-y-6 overflow-y-auto px-5 pb-6 sm:px-7">
          <MissionBody mission={mission} data={data} color={color} />
        </div>
      </motion.div>
    </div>
  );
}

function Meta({ items }: { items: string[] }) {
  const shown = items.filter(Boolean);
  if (shown.length === 0) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/60">
      {shown.map((s) => (
        <span key={s}>{s}</span>
      ))}
    </p>
  );
}

function MissionBody({
  mission,
  data,
  color,
}: {
  mission: Mission;
  data: Portfolio;
  color: string;
}) {
  switch (mission.kind) {
    case 'experience': {
      const x = mission.item;
      return (
        <>
          <div className="flex items-center gap-3">
            <SafeImage
              src={x.logo}
              alt={`${x.company} logo`}
              className="h-10 w-10 rounded bg-white object-contain p-1"
            />
            <Meta items={[formatRange(x.start, x.end), x.location]} />
          </div>
          {x.summary && <p className="text-lg leading-snug">{x.summary}</p>}
          {x.highlights.length > 0 && (
            <Section title="Highlights">
              <Highlights items={x.highlights} />
            </Section>
          )}
          {x.tech.length > 0 && (
            <Section title="Tech">
              <TechChips items={x.tech} color={color} />
            </Section>
          )}
        </>
      );
    }
    case 'education': {
      const x = mission.item;
      return (
        <>
          <Meta items={[formatRange(x.start, x.end), x.grade]} />
          {x.highlights.length > 0 && (
            <Section title="Highlights">
              <Highlights items={x.highlights} />
            </Section>
          )}
        </>
      );
    }
    case 'project': {
      const x = mission.item;
      return (
        <>
          {x.summary && <p className="text-lg leading-snug">{x.summary}</p>}
          <MediaGallery media={x.media} title={x.name} />
          {x.description && <p className="leading-relaxed text-white/85">{x.description}</p>}
          {(x.problem || x.impact) && (
            <div className="grid gap-3 sm:grid-cols-2">
              {x.problem && (
                <div className="rounded-lg bg-white/5 p-4">
                  <h3 className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">
                    The problem
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{x.problem}</p>
                </div>
              )}
              {x.impact && (
                <div className="rounded-lg p-4" style={{ backgroundColor: `${color}22` }}>
                  <h3 className="text-xs font-bold tracking-[0.2em] uppercase" style={{ color }}>
                    Impact
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed">{x.impact}</p>
                </div>
              )}
            </div>
          )}
          {x.tech.length > 0 && (
            <Section title="Tech">
              <TechChips items={x.tech} color={color} />
            </Section>
          )}
          {x.links.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {x.links.map((l) => (
                <LinkButton key={l.url} url={l.url} label={l.label} icon="link" color={color} />
              ))}
            </div>
          )}
        </>
      );
    }
    case 'skills':
      return (
        <div className="grid gap-6 sm:grid-cols-2">
          {data.skills.map((g) => (
            <Section key={g.category} title={g.category}>
              <div className="space-y-2.5">
                {g.items.map((s) => (
                  <SkillBar key={s.name} name={s.name} level={s.level} color={color} />
                ))}
              </div>
            </Section>
          ))}
        </div>
      );
    case 'contact':
      return (
        <>
          {data.profile.bio && <p className="leading-relaxed text-white/85">{data.profile.bio}</p>}
          <div className="flex flex-wrap gap-2">
            {data.contact.map((c) => (
              <LinkButton
                key={c.id}
                url={c.url}
                label={c.value || c.label}
                icon={c.icon}
                color={color}
              />
            ))}
            {assetExists(data.profile.resumeUrl) && (
              <LinkButton url={data.profile.resumeUrl} label="Résumé" icon="file" color={color} />
            )}
          </div>
        </>
      );
  }
}
