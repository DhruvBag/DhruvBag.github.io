import { create } from 'zustand';
import type { Portfolio } from '../data/schema';
import { loadPortfolio, type PortfolioIssue } from '../data/loadPortfolio';
import { loadAssetManifest } from '../data/assets';

type PortfolioState =
  | { status: 'idle' | 'loading'; data: null; error: null }
  | { status: 'ready'; data: Portfolio; error: null }
  | { status: 'error'; data: null; error: { title: string; issues: PortfolioIssue[] } };

interface PortfolioStore {
  state: PortfolioState;
  load: () => Promise<void>;
}

export const usePortfolioStore = create<PortfolioStore>((set, get) => ({
  state: { status: 'idle', data: null, error: null },
  load: async () => {
    if (get().state.status === 'loading') return;
    set({ state: { status: 'loading', data: null, error: null } });
    // Dev-only: `?data=/data/other.json` loads an alternate file, handy for testing edits.
    const override = import.meta.env.DEV
      ? new URLSearchParams(window.location.search).get('data')
      : null;
    const [result] = await Promise.all([
      loadPortfolio(override?.startsWith('/') ? override : undefined),
      loadAssetManifest(),
    ]);
    if (result.ok) {
      set({ state: { status: 'ready', data: result.data, error: null } });
    } else {
      set({
        state: {
          status: 'error',
          data: null,
          error: { title: result.title, issues: result.issues },
        },
      });
    }
  },
}));

/**
 * Access loaded portfolio content. Only call from components rendered after loading
 * succeeded (everything under <App> once status === 'ready').
 */
export function usePortfolio(): Portfolio {
  const data = usePortfolioStore((s) => s.state.data);
  if (!data) throw new Error('usePortfolio() called before portfolio.json finished loading');
  return data;
}
