import { useState, type ReactNode } from 'react';
import { assetExists } from '../data/assets';
import type { Project } from '../data/schema';
import { isExternal, safeUrl } from '../utils/url';
import { Icon } from './Icon';

/** Small presentational pieces shared by mission cards and Recruiter Mode. */

export function TechChips({ items, color }: { items: string[]; color?: string }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Tech used">
      {items.map((t) => (
        <li
          key={t}
          className="rounded-full border px-2.5 py-0.5 text-xs font-semibold"
          style={{ borderColor: color ?? 'currentColor', color }}
        >
          {t}
        </li>
      ))}
    </ul>
  );
}

export function Highlights({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-2">
      {items.map((h, i) => (
        <li key={i} className="flex gap-2.5 text-sm leading-relaxed text-white/85">
          <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>{h}</span>
        </li>
      ))}
    </ul>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h3 className="text-xs font-bold tracking-[0.2em] text-white/50 uppercase">{title}</h3>
      {children}
    </section>
  );
}

/** Hides itself if the image fails to load (missing assets must not show broken icons). */
export function SafeImage({
  src,
  alt,
  className,
}: {
  src: string | undefined;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!assetExists(src) || failed) return null;
  return (
    <img src={src} alt={alt} className={className} loading="lazy" onError={() => setFailed(true)} />
  );
}

export function MediaGallery({ media, title }: { media: Project['media']; title: string }) {
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const visible = media.filter((m) => assetExists(m.src) && !failed.has(m.src));
  if (visible.length === 0) return null;
  const fail = (src: string) => setFailed((s) => new Set(s).add(src));
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {visible.map((m) =>
        m.type === 'image' ? (
          <img
            key={m.src}
            src={m.src}
            alt={m.alt ?? `${title} screenshot`}
            loading="lazy"
            className="aspect-video w-full rounded-lg object-cover"
            onError={() => fail(m.src)}
          />
        ) : (
          <video
            key={m.src}
            src={m.src}
            className="aspect-video w-full rounded-lg object-cover"
            autoPlay
            muted
            loop
            playsInline
            aria-label={m.alt ?? `${title} video`}
            onError={() => fail(m.src)}
          />
        ),
      )}
    </div>
  );
}

export function LinkButton({
  url,
  label,
  icon,
  color,
}: {
  url: string;
  label: string;
  icon?: string;
  color?: string;
}) {
  const href = safeUrl(url);
  // Site files (e.g. the résumé PDF) that haven't been added yet are hidden, not 404 links.
  if (!href || !assetExists(href)) return null;
  const external = isExternal(href);
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="inline-flex items-center gap-2 rounded-md bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      style={color ? { boxShadow: `inset 0 -2px 0 ${color}` } : undefined}
    >
      {icon && <Icon name={icon} size={16} />}
      {label}
      {external && <Icon name="external" size={14} className="opacity-60" />}
    </a>
  );
}

export function SkillBar({ name, level, color }: { name: string; level: number; color: string }) {
  const pct = Math.max(0, Math.min(10, level)) * 10;
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span>{name}</span>
        <span className="text-white/50 tabular-nums">{level}/10</span>
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-sm bg-white/10"
        role="meter"
        aria-label={name}
        aria-valuemin={0}
        aria-valuemax={10}
        aria-valuenow={level}
      >
        <div className="h-full rounded-sm" style={{ width: `${pct}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
