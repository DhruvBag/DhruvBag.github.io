import type { District as DistrictData, Section } from '../../data/schema';
import { usePortfolio } from '../../store/usePortfolioStore';
import type { Building, Spot } from '../layout';
import { Palms } from '../Props';
import type { ReactNode } from 'react';
import { Buildings, DECOR_CULL } from './Buildings';
import { DistanceCull } from '../DistanceCull';
import { Boardwalk, Containers, Cranes, FerrisWheel, GymRigs, Trees } from './Decor';

interface Props {
  district: DistrictData;
  buildings: Building[];
  spots: Spot[];
}

/** Ground finish per section: campus lawn, downtown plaza, dock concrete, beach sand, pier boards. */
const GROUND: Record<Section, string> = {
  education: '#3d6b47',
  experience: '#3a3444',
  projects: '#4b4a54',
  skills: '#d8b98c',
  contact: '#7a5a3e',
};

/**
 * A district built from its JSON entry. `section` picks the look; position, radius and
 * themeColor shape it. Any number of districts per section works.
 */
export function District({ district, buildings, spots }: Props) {
  const { theme, world } = usePortfolio();
  const [x, , z] = district.position;
  const neon = [district.themeColor, theme.primary, theme.secondary, theme.accent];
  const hub: [number, number] = [world.spawnPoint[0], world.spawnPoint[2]];

  let content;
  switch (district.section) {
    case 'experience':
      content = (
        <Buildings
          id={district.id}
          buildings={buildings}
          windowDensity={0.6}
          neon={neon}
          signChance={0.45}
          crowns
        />
      );
      break;
    case 'education':
      content = (
        <>
          <Buildings
            id={district.id}
            buildings={buildings}
            windowDensity={0.35}
            neon={[district.themeColor]}
            signChance={0.1}
          />
          <Far d={district}>
            <Trees spots={spots} />
          </Far>
        </>
      );
      break;
    case 'projects':
      content = (
        <>
          <Containers id={district.id} buildings={buildings} />
          <Far d={district}>
            <Cranes spots={spots} color={district.themeColor} />
          </Far>
        </>
      );
      break;
    case 'skills': {
      const half = Math.ceil(spots.length / 2);
      content = (
        <>
          <Buildings
            id={district.id}
            buildings={buildings}
            windowDensity={0.2}
            neon={neon}
            signChance={0.5}
          />
          <Far d={district}>
            <Palms spots={spots.slice(0, half)} />
            <GymRigs spots={spots.slice(half)} />
          </Far>
          <Boardwalk district={district} hub={hub} />
        </>
      );
      break;
    }
    case 'contact': {
      const wheel = spots[0];
      content = (
        <>
          <Buildings
            id={district.id}
            buildings={buildings}
            windowDensity={0.3}
            neon={neon}
            signChance={0.6}
          />
          {wheel && <FerrisWheel spot={wheel} color={district.themeColor} />}
        </>
      );
      break;
    }
  }

  return (
    <group name={`district-${district.id}`}>
      <mesh position={[x, 0.012, z]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[district.radius, 64]} />
        <meshStandardMaterial color={GROUND[district.section]} roughness={0.95} />
      </mesh>
      <mesh position={[x, 0.035, z]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[district.radius - 0.35, district.radius, 96]} />
        <meshBasicMaterial
          color={district.themeColor}
          toneMapped={false}
          transparent
          opacity={0.9}
        />
      </mesh>
      {content}
    </group>
  );
}

/** Wrap a district's small props so they're skipped when the camera is far away. */
function Far({ d, children }: { d: DistrictData; children: ReactNode }) {
  return (
    <DistanceCull x={d.position[0]} z={d.position[2]} distance={d.radius + DECOR_CULL}>
      {children}
    </DistanceCull>
  );
}
