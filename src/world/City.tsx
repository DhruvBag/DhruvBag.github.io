import { usePortfolio } from '../store/usePortfolioStore';
import { District } from './districts/District';
import { Props } from './Props';
import { Roads } from './Roads';
import { useCityLayout } from './useCityLayout';

/** Every district in portfolio.json becomes a district here — no per-district code. */
export function City() {
  const { districts } = usePortfolio();
  const layout = useCityLayout();
  return (
    <group>
      <Roads />
      <Props />
      {districts.map((d) => (
        <District
          key={d.id}
          district={d}
          buildings={layout.buildings[d.id] ?? []}
          spots={layout.spots[d.id] ?? []}
        />
      ))}
    </group>
  );
}
