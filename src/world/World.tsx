import { usePortfolio } from '../store/usePortfolioStore';
import { City } from './City';
import { Ground } from './Ground';
import { Lights } from './Lights';
import { Sky } from './Sky';
import { Water } from './Water';

/** Static scene: sky and time of day, lights, sea, island ground and the city. */
export function World() {
  const { world, theme } = usePortfolio();
  return (
    <>
      <color attach="background" args={[theme.background]} />
      <fogExp2 attach="fog" args={[world.fogColor, world.fogDensity]} />
      <Sky />
      <Lights />
      <Water />
      <Ground />
      <City />
    </>
  );
}
