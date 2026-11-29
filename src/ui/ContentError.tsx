import type { PortfolioIssue } from '../data/loadPortfolio';

interface Props {
  title: string;
  issues: PortfolioIssue[];
  onRetry: () => void;
}

/** Friendly replacement for a white screen when portfolio.json is missing or invalid. */
export function ContentError({ title, issues, onRetry }: Props) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#0B0B14] p-4 text-white">
      <section
        role="alert"
        className="w-full max-w-xl rounded-xl border border-[#FF4FA3]/40 bg-white/5 p-6 shadow-2xl"
      >
        <p className="text-xs tracking-[0.3em] text-[#FF4FA3] uppercase">Content error</p>
        <h1 className="mt-2 text-2xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-white/70">
          Fix the fields below in <code className="text-[#3DDCFF]">public/data/portfolio.json</code>{' '}
          and reload. See <code className="text-[#3DDCFF]">docs/EDITING_CONTENT.md</code> for help.
        </p>
        <ul className="mt-4 max-h-[50vh] space-y-2 overflow-auto">
          {issues.map((issue, i) => (
            <li key={i} className="rounded-md bg-black/40 px-3 py-2 font-mono text-sm">
              <span className="text-[#FFB547]">{issue.path}</span>
              <span className="text-white/50">: </span>
              <span>{issue.message}</span>
            </li>
          ))}
        </ul>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 rounded-md bg-[#FF4FA3] px-4 py-2 font-semibold text-black hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          Try again
        </button>
      </section>
    </main>
  );
}
