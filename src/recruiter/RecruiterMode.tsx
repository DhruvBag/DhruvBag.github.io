import type { Mode } from '../utils/mode';
import { existingAsset } from '../data/assets';
import { CITY_HREF } from '../utils/mode';
import { hasWebGL } from '../utils/device';
import { formatRange } from '../utils/format';
import { usePortfolio } from '../store/usePortfolioStore';
import { Icon } from '../ui/Icon';
import { Highlights, LinkButton, MediaGallery, SafeImage, SkillBar, TechChips } from '../ui/parts';

type Reason = Extract<Mode, { kind: 'simple' }>['reason'];

const NOTICE: Record<Reason, string | null> = {
  route: null,
  'no-webgl': "Your browser can't show the 3D city, so here's the simple version.",
  'reduced-motion': 'You prefer reduced motion, so this is the simple version.',
};

function SectionTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="mb-6 font-heading text-4xl tracking-wide text-white uppercase">
      {children}
    </h2>
  );
}

/**
 * Plain, accessible one-page portfolio built from the same portfolio.json.
 * Never imports three.js or any 3D code; reachable at /simple.
 */
export default function RecruiterMode({ reason }: { reason: Reason }) {
  const data = usePortfolio();
  const { profile, contact, experience, projects, skills, education, stats, theme } = data;
  const canDo3D = hasWebGL();
  const notice = NOTICE[reason];
  const resumeHref = existingAsset(profile.resumeUrl);
  // Featured projects first, otherwise keep JSON order.
  const orderedProjects = [...projects].sort((a, b) => Number(b.featured) - Number(a.featured));
  const nav = [
    experience.length > 0 && { id: 'experience', label: 'Experience' },
    projects.length > 0 && { id: 'projects', label: 'Projects' },
    skills.length > 0 && { id: 'skills', label: 'Skills' },
    education.length > 0 && { id: 'education', label: 'Education' },
    { id: 'contact', label: 'Contact' },
  ].filter((x): x is { id: string; label: string } => Boolean(x));

  return (
    <div className="min-h-dvh bg-bg text-white/90">
      <a
        href="#main"
        className="sr-only z-50 rounded bg-white px-3 py-2 text-black focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>

      {notice && canDo3D && (
        <div className="bg-white/10 px-4 py-2 text-center text-sm" role="note">
          {notice}{' '}
          <a href={CITY_HREF} className="font-semibold text-secondary underline underline-offset-2">
            Try the 3D city
          </a>
        </div>
      )}
      {notice && !canDo3D && (
        <div className="bg-white/10 px-4 py-2 text-center text-sm" role="note">
          {notice}
        </div>
      )}

      <header className="sticky top-0 z-40 border-b border-white/10 bg-bg/90 backdrop-blur">
        <nav
          className="mx-auto flex max-w-5xl items-center gap-4 overflow-x-auto px-4 py-3 text-sm sm:px-6"
          aria-label="Sections"
        >
          <a
            href="#top"
            className="shrink-0 font-heading text-xl tracking-wide text-white uppercase"
          >
            {profile.name}
          </a>
          <ul className="ml-auto flex shrink-0 gap-4">
            {nav.map((n) => (
              <li key={n.id}>
                <a href={`#${n.id}`} className="text-white/75 hover:text-white">
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          {canDo3D && (
            <a
              href={CITY_HREF}
              className="hidden shrink-0 rounded-md bg-primary px-3 py-1.5 font-semibold text-black hover:brightness-110 sm:inline-block"
            >
              Explore the 3D city
            </a>
          )}
        </nav>
      </header>

      <main id="main" className="mx-auto max-w-5xl space-y-20 px-4 py-12 sm:px-6 sm:py-16">
        {/* Hero */}
        <section
          id="top"
          aria-labelledby="hero-name"
          className="flex flex-col gap-8 sm:flex-row sm:items-center"
        >
          <SafeImage
            src={profile.portrait}
            alt={`Portrait of ${profile.name}`}
            className="h-32 w-32 shrink-0 rounded-2xl object-cover sm:h-40 sm:w-40"
          />
          <div>
            <h1
              id="hero-name"
              className="font-heading text-5xl leading-none tracking-wide text-white uppercase sm:text-7xl"
            >
              {profile.name}
            </h1>
            {profile.title && <p className="mt-3 text-xl text-white">{profile.title}</p>}
            {profile.tagline && <p className="mt-1 text-white/75">{profile.tagline}</p>}
            {profile.location && (
              <p className="mt-2 flex items-center gap-1.5 text-sm text-white/70">
                <Icon name="map-pin" size={14} /> {profile.location}
              </p>
            )}
            {profile.bio && <p className="mt-4 max-w-2xl leading-relaxed">{profile.bio}</p>}
            <div className="mt-5 flex flex-wrap gap-2">
              {resumeHref && (
                <LinkButton
                  url={resumeHref}
                  label="Download résumé"
                  icon="file"
                  color={theme.primary}
                />
              )}
              {contact.map((c) => (
                <LinkButton key={c.id} url={c.url} label={c.label} icon={c.icon} />
              ))}
            </div>
          </div>
        </section>

        {stats.customStats.length > 0 && (
          <section aria-label="Highlights">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {stats.customStats.map((s) => (
                <div key={s.label} className="rounded-lg border border-white/10 bg-white/5 p-4">
                  <dt className="text-xs text-white/70">{s.label}</dt>
                  <dd className="font-heading text-3xl tracking-wide text-white">{s.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {experience.length > 0 && (
          <section aria-labelledby="experience">
            <SectionTitle id="experience">Experience</SectionTitle>
            <ol className="space-y-10">
              {experience.map((x) => (
                <li key={x.id} className="grid gap-3 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-8">
                  <p className="text-sm text-white/70">{formatRange(x.start, x.end)}</p>
                  <article>
                    <div className="flex items-center gap-3">
                      <SafeImage
                        src={x.logo}
                        alt=""
                        className="h-9 w-9 rounded bg-white object-contain p-1"
                      />
                      <div>
                        <h3 className="text-xl font-bold text-white">
                          {x.role}
                          {x.role && x.company ? ' · ' : ''}
                          {x.company}
                        </h3>
                        {x.location && <p className="text-sm text-white/70">{x.location}</p>}
                      </div>
                    </div>
                    {x.summary && <p className="mt-3">{x.summary}</p>}
                    <div className="mt-3">
                      <Highlights items={x.highlights} />
                    </div>
                    <div className="mt-4">
                      <TechChips items={x.tech} color={theme.secondary} />
                    </div>
                  </article>
                </li>
              ))}
            </ol>
          </section>
        )}

        {projects.length > 0 && (
          <section aria-labelledby="projects">
            <SectionTitle id="projects">Projects</SectionTitle>
            <ul className="grid gap-5 md:grid-cols-2">
              {orderedProjects.map((p) => (
                <li
                  key={p.id}
                  className="flex flex-col rounded-xl border border-white/10 bg-white/5 p-5"
                >
                  <article className="flex flex-1 flex-col gap-3">
                    <h3 className="text-xl font-bold text-white">{p.name}</h3>
                    {p.summary && <p className="text-white/85">{p.summary}</p>}
                    <MediaGallery media={p.media} title={p.name} />
                    {p.description && (
                      <p className="text-sm leading-relaxed text-white/80">{p.description}</p>
                    )}
                    {p.impact && (
                      <p className="text-sm">
                        <span className="font-semibold text-accent">Impact: </span>
                        {p.impact}
                      </p>
                    )}
                    <div className="mt-auto space-y-3 pt-2">
                      <TechChips items={p.tech} color={theme.secondary} />
                      {p.links.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {p.links.map((l) => (
                            <LinkButton
                              key={l.url}
                              url={l.url}
                              label={`${l.label}: ${p.name}`}
                              icon="link"
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          </section>
        )}

        {skills.length > 0 && (
          <section aria-labelledby="skills">
            <SectionTitle id="skills">Skills</SectionTitle>
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {skills.map((g) => (
                <div key={g.category}>
                  <h3 className="mb-3 text-sm font-bold tracking-[0.15em] text-white/80 uppercase">
                    {g.category}
                  </h3>
                  <div className="space-y-2.5">
                    {g.items.map((s) => (
                      <SkillBar key={s.name} name={s.name} level={s.level} color={theme.primary} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {education.length > 0 && (
          <section aria-labelledby="education">
            <SectionTitle id="education">Education</SectionTitle>
            <ul className="space-y-6">
              {education.map((e) => (
                <li key={e.id}>
                  <h3 className="text-xl font-bold text-white">{e.institution}</h3>
                  <p className="text-white/85">{[e.degree, e.grade].filter(Boolean).join(' · ')}</p>
                  {formatRange(e.start, e.end) && (
                    <p className="text-sm text-white/70">{formatRange(e.start, e.end)}</p>
                  )}
                  <div className="mt-2">
                    <Highlights items={e.highlights} />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section aria-labelledby="contact">
          <SectionTitle id="contact">Contact</SectionTitle>
          <ul className="space-y-2">
            {contact.map((c) => (
              <li key={c.id} className="flex items-center gap-3">
                <Icon name={c.icon} size={18} className="text-secondary" />
                <span className="w-20 text-sm text-white/70">{c.label}</span>
                <LinkButton url={c.url} label={c.value} />
              </li>
            ))}
          </ul>
          {resumeHref && (
            <div className="mt-6">
              <LinkButton
                url={resumeHref}
                label="Download résumé"
                icon="file"
                color={theme.primary}
              />
            </div>
          )}
        </section>
      </main>

      <footer className="border-t border-white/10 px-4 py-6 text-center text-sm text-white/70">
        {canDo3D ? (
          <a href={CITY_HREF} className="underline underline-offset-2 hover:text-white">
            Explore this portfolio as a 3D city
          </a>
        ) : (
          profile.name
        )}
      </footer>
    </div>
  );
}
