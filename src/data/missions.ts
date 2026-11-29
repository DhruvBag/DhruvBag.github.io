import type { District, Education, Experience, Portfolio, Project, Section, Vec3 } from './schema';
import { assetExists } from './assets';
import { markerWorldPosition } from '../utils/coords';

/**
 * Every mission marker in the city, derived from portfolio.json.
 * - one per education / experience / project entry (placed by its `marker`)
 * - one at the centre of each `skills` / `contact` district (those sections have no items)
 * Adding an entry to the JSON adds a mission here; markers, HUD progress, map and
 * Recruiter Mode all read this list.
 */

interface MissionBase {
  id: string;
  section: Section;
  district: District;
  position: Vec3;
  /** Short label for prompts and map entries. */
  title: string;
  subtitle: string;
}

export type Mission =
  | (MissionBase & { kind: 'education'; item: Education })
  | (MissionBase & { kind: 'experience'; item: Experience })
  | (MissionBase & { kind: 'project'; item: Project })
  | (MissionBase & { kind: 'skills' })
  | (MissionBase & { kind: 'contact' });

export const DISTRICT_MISSION_PREFIX = 'district:';

export function buildMissions(data: Portfolio): Mission[] {
  const out: Mission[] = [];
  const findDistrict = (id: string) => data.districts.find((d) => d.id === id);

  for (const item of data.education) {
    const district = findDistrict(item.marker.district);
    const position = markerWorldPosition(item.marker, data.districts);
    if (!district || !position) continue;
    out.push({
      kind: 'education',
      id: item.id,
      section: 'education',
      district,
      position,
      title: item.institution,
      subtitle: item.degree,
      item,
    });
  }
  for (const item of data.experience) {
    const district = findDistrict(item.marker.district);
    const position = markerWorldPosition(item.marker, data.districts);
    if (!district || !position) continue;
    out.push({
      kind: 'experience',
      id: item.id,
      section: 'experience',
      district,
      position,
      title: item.company,
      subtitle: item.role,
      item,
    });
  }
  for (const item of data.projects) {
    const district = findDistrict(item.marker.district);
    const position = markerWorldPosition(item.marker, data.districts);
    if (!district || !position) continue;
    out.push({
      kind: 'project',
      id: item.id,
      section: 'projects',
      district,
      position,
      title: item.missionTitle ?? item.name,
      subtitle: item.missionTitle ? item.name : item.summary,
      item,
    });
  }
  for (const district of data.districts) {
    if (district.section !== 'skills' && district.section !== 'contact') continue;
    // Skip empty sections so we never show a mission with nothing inside.
    if (district.section === 'skills' && data.skills.length === 0) continue;
    if (
      district.section === 'contact' &&
      data.contact.length === 0 &&
      !assetExists(data.profile.resumeUrl)
    )
      continue;
    out.push({
      kind: district.section,
      id: `${DISTRICT_MISSION_PREFIX}${district.id}`,
      section: district.section,
      district,
      position: [...district.position],
      title: district.name,
      subtitle: district.description,
    });
  }
  return out;
}

const cache = new WeakMap<Portfolio, Mission[]>();

/** Memoised per loaded portfolio object, so every caller shares one array. */
export function getMissions(data: Portfolio): Mission[] {
  let missions = cache.get(data);
  if (!missions) {
    missions = buildMissions(data);
    cache.set(data, missions);
  }
  return missions;
}
