import { useMemo } from 'react';
import { usePortfolio } from '../store/usePortfolioStore';
import { buildCityLayout, type CityLayout } from './layout';

export function useCityLayout(): CityLayout {
  const data = usePortfolio();
  return useMemo(() => buildCityLayout(data), [data]);
}
