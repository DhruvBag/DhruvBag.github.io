import { usePortfolio } from '../store/usePortfolioStore';
import { useGameStore } from '../store/useGameStore';
import { Icon } from './Icon';
import { OverlayShell } from './OverlayShell';

const MAX_STARS = 5;

function SegmentBar({ level, color }: { level: number; color: string }) {
  const filled = Math.round(Math.max(0, Math.min(10, level)));
  return (
    <div className="flex gap-0.5" aria-hidden>
      {Array.from({ length: 10 }, (_, i) => (
        <span
          key={i}
          className="h-2.5 flex-1 skew-x-[-12deg] rounded-[1px]"
          style={{ backgroundColor: i < filled ? color : 'rgba(255,255,255,0.12)' }}
        />
      ))}
    </div>
  );
}

/** GTA-style stats (Tab): wanted level, headline numbers and skill bars from portfolio.json. */
export default function StatsScreen() {
  const { profile, stats, skills, theme } = usePortfolio();
  const close = () => useGameStore.getState().setOverlay('none');
  const palette = [theme.primary, theme.secondary, theme.accent];

  return (
    <OverlayShell title="Stats" hotkey="Tab" onClose={close}>
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-heading text-3xl tracking-wide uppercase">{profile.name}</p>
            {profile.title && <p className="text-white/70">{profile.title}</p>}
          </div>
          {stats.wantedLevel > 0 && (
            <div className="sm:text-right">
              <div
                className="flex gap-1 sm:justify-end"
                role="img"
                aria-label={`Wanted level ${stats.wantedLevel} of ${MAX_STARS}`}
              >
                {Array.from({ length: MAX_STARS }, (_, i) => (
                  <Icon
                    key={i}
                    name="star"
                    size={28}
                    strokeWidth={1.5}
                    className={
                      i < stats.wantedLevel
                        ? 'fill-accent text-accent drop-shadow-[0_0_6px_var(--theme-accent)]'
                        : 'text-white/25'
                    }
                  />
                ))}
              </div>
              {stats.wantedLabel && (
                <p className="mt-1 text-sm font-semibold tracking-wide text-accent uppercase">
                  {stats.wantedLabel}
                </p>
              )}
            </div>
          )}
        </div>

        {stats.customStats.length > 0 && (
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {stats.customStats.map((s) => (
              <div key={s.label} className="rounded-lg border border-white/10 bg-white/5 p-3">
                <dt className="text-xs text-white/60">{s.label}</dt>
                <dd className="font-heading text-3xl tracking-wide">{s.value}</dd>
              </div>
            ))}
          </dl>
        )}

        {skills.length > 0 && (
          <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
            {skills.map((group, gi) => {
              const color = palette[gi % palette.length] ?? theme.primary;
              return (
                <section key={group.category}>
                  <h3
                    className="mb-2 text-xs font-bold tracking-[0.2em] uppercase"
                    style={{ color }}
                  >
                    {group.category}
                  </h3>
                  <ul className="space-y-2">
                    {group.items.map((s) => (
                      <li
                        key={s.name}
                        className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)] items-center gap-3"
                      >
                        <span className="truncate text-sm">
                          {s.name}
                          <span className="sr-only">: {s.level} out of 10</span>
                        </span>
                        <SegmentBar level={s.level} color={color} />
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}
      </div>
    </OverlayShell>
  );
}
