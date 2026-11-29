import { z } from 'zod';

/**
 * Single source of truth for portfolio content.
 * TypeScript types are inferred from this schema — do not hand-write them elsewhere.
 * Optional fields default to empty values so components can render "nothing" instead of crashing.
 */

const vec3 = z.tuple([z.number(), z.number(), z.number()]);
const hexColor = z
  .string()
  .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, 'must be a hex colour like #FF4FA3');
const assetPath = z.string();
const optionalAsset = z.string().optional();

export const sectionSchema = z.enum(['education', 'experience', 'projects', 'skills', 'contact']);

const markerSchema = z.object({
  district: z.string().min(1),
  offset: vec3.default([0, 0, 0]),
});

const linkSchema = z.object({ label: z.string(), url: z.string() });

const mediaSchema = z.object({
  type: z.enum(['image', 'video']),
  src: assetPath,
  alt: z.string().optional(),
});

export const metaSchema = z.object({
  siteTitle: z.string(),
  description: z.string().default(''),
  ogImage: optionalAsset,
  favicon: optionalAsset,
});

export const profileSchema = z.object({
  name: z.string().min(1),
  title: z.string().default(''),
  tagline: z.string().default(''),
  location: z.string().default(''),
  avatarModel: optionalAsset,
  portrait: optionalAsset,
  resumeUrl: optionalAsset,
  bio: z.string().default(''),
});

export const contactSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  url: z.string(),
  icon: z.string().default('link'),
});

export const districtSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  section: sectionSchema,
  position: vec3,
  radius: z.number().positive(),
  themeColor: hexColor,
  blipIcon: z.string().default('circle'),
  description: z.string().default(''),
});

export const educationSchema = z.object({
  id: z.string().min(1),
  institution: z.string(),
  degree: z.string().default(''),
  start: z.string().default(''),
  end: z.string().default(''),
  grade: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  marker: markerSchema,
});

export const experienceSchema = z.object({
  id: z.string().min(1),
  company: z.string(),
  role: z.string().default(''),
  start: z.string().default(''),
  end: z.string().default(''),
  location: z.string().default(''),
  logo: optionalAsset,
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  tech: z.array(z.string()).default([]),
  marker: markerSchema,
});

export const projectSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  missionTitle: z.string().optional(),
  summary: z.string().default(''),
  description: z.string().default(''),
  problem: z.string().default(''),
  impact: z.string().default(''),
  tech: z.array(z.string()).default([]),
  media: z.array(mediaSchema).default([]),
  links: z.array(linkSchema).default([]),
  featured: z.boolean().default(false),
  billboard: z.boolean().default(false),
  marker: markerSchema,
});

export const skillGroupSchema = z.object({
  category: z.string(),
  items: z.array(z.object({ name: z.string(), level: z.number().min(0).max(10) })).default([]),
});

export const statsSchema = z.object({
  wantedLevel: z.number().int().min(0).max(5).default(0),
  wantedLabel: z.string().default(''),
  customStats: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
});

export const npcSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  model: optionalAsset,
  position: vec3,
  rotationY: z.number().default(0),
  dialogue: z.array(z.string()).default([]),
});

export const collectibleSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  description: z.string().default(''),
  position: vec3,
});

export const vehicleSchema = z.object({
  id: z.string().min(1),
  model: optionalAsset,
  spawn: vec3,
  rotationY: z.number().default(0),
});

export const radioSchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  tracks: z.array(assetPath).default([]),
});

export const qualitySchema = z.enum(['auto', 'low', 'medium', 'high']);

/** Optional sound files. Anything missing falls back to sounds synthesized in code. */
export const soundsSchema = z.object({
  ambient: optionalAsset,
  footstep: optionalAsset,
  click: optionalAsset,
  missionPassed: optionalAsset,
  pickup: optionalAsset,
  engine: optionalAsset,
});

export const portfolioSchema = z
  .object({
    $schemaVersion: z.literal(1),
    meta: metaSchema,
    profile: profileSchema,
    contact: z.array(contactSchema).default([]),
    districts: z.array(districtSchema).min(1, 'at least one district is required'),
    education: z.array(educationSchema).default([]),
    experience: z.array(experienceSchema).default([]),
    projects: z.array(projectSchema).default([]),
    skills: z.array(skillGroupSchema).default([]),
    stats: statsSchema.default({ wantedLevel: 0, wantedLabel: '', customStats: [] }),
    npcs: z.array(npcSchema).default([]),
    collectibles: z.array(collectibleSchema).default([]),
    vehicles: z.array(vehicleSchema).default([]),
    radio: z.array(radioSchema).default([]),
    sounds: soundsSchema.default({}),
    loadingScreen: z
      .object({
        artwork: z.array(assetPath).default([]),
        tips: z.array(z.string()).default([]),
      })
      .default({ artwork: [], tips: [] }),
    ui: z.object({
      missionPassedText: z.string().default('MISSION PASSED'),
      missionPassedSubtext: z.string().default(''),
      recruiterModeLabel: z.string().default('Skip to simple view'),
      controlsHint: z.string().default(''),
    }),
    world: z.object({
      spawnPoint: vec3.default([0, 0, 0]),
      spawnRotationY: z.number().default(0),
      timeOfDay: z.enum(['sunrise', 'day', 'sunset', 'night']).default('sunset'),
      dayNightCycle: z.boolean().default(false),
      cycleMinutes: z.number().positive().default(10),
      fogColor: hexColor.default('#F4A27A'),
      fogDensity: z.number().min(0).max(0.2).default(0.008),
      worldSize: z.number().positive().default(200),
      minimapImage: optionalAsset,
    }),
    theme: z.object({
      primary: hexColor,
      secondary: hexColor,
      accent: hexColor,
      background: hexColor,
      text: hexColor,
      headingFont: z.string().default('Anton'),
      bodyFont: z.string().default('Inter'),
    }),
    settings: z.object({
      defaultQuality: qualitySchema.default('auto'),
      enableSound: z.boolean().default(true),
      defaultVolume: z.number().min(0).max(1).default(0.6),
      enablePostProcessing: z.boolean().default(true),
      showFps: z.boolean().default(false),
    }),
  })
  .superRefine((data, ctx) => {
    for (const issue of crossChecks(data)) ctx.addIssue({ code: 'custom', ...issue });
  });

interface IdItem {
  id: string;
}
interface MarkerItem extends IdItem {
  marker: { district: string };
}
/** `null` entries are items that failed basic validation; they keep their index but are skipped. */
type List<T> = ReadonlyArray<T | null>;
interface CrossCheckInput {
  districts: List<IdItem>;
  education: List<MarkerItem>;
  experience: List<MarkerItem>;
  projects: List<MarkerItem>;
  npcs: List<IdItem>;
  collectibles: List<IdItem>;
  vehicles: List<IdItem>;
  radio: List<IdItem>;
  contact: List<IdItem>;
}

/** Rules that span fields: marker → district references and id uniqueness. */
function crossChecks(data: CrossCheckInput): Array<{ path: (string | number)[]; message: string }> {
  const issues: Array<{ path: (string | number)[]; message: string }> = [];
  const districtIds = new Set(data.districts.flatMap((d) => (d ? [d.id] : [])));
  const missionLists = [
    ['education', data.education],
    ['experience', data.experience],
    ['projects', data.projects],
  ] as const;

  // Every marker must point at a district that exists.
  for (const [key, list] of missionLists) {
    list.forEach((item, i) => {
      if (item && !districtIds.has(item.marker.district)) {
        issues.push({
          path: [key, i, 'marker', 'district'],
          message: `unknown district "${item.marker.district}". Use one of: ${[...districtIds].join(', ')}`,
        });
      }
    });
  }

  // IDs must be unique within each list (they key localStorage progress and React lists).
  const idLists = {
    districts: data.districts,
    npcs: data.npcs,
    collectibles: data.collectibles,
    vehicles: data.vehicles,
    radio: data.radio,
    contact: data.contact,
  };
  for (const [key, list] of Object.entries(idLists)) {
    const seen = new Set<string>();
    list.forEach((item, i) => {
      if (!item) return;
      if (seen.has(item.id))
        issues.push({ path: [key, i, 'id'], message: `duplicate id "${item.id}"` });
      seen.add(item.id);
    });
  }

  // Mission ids share one progress tracker, so they must be unique across all three sections.
  const missionIds = new Set<string>();
  for (const [key, list] of missionLists) {
    list.forEach((item, i) => {
      if (!item) return;
      if (missionIds.has(item.id)) {
        issues.push({
          path: [key, i, 'id'],
          message: `id "${item.id}" is already used by another mission`,
        });
      }
      missionIds.add(item.id);
    });
  }
  return issues;
}

/** Lenient shape used to run cross-checks even when other fields fail validation. */
const looseId = z.object({ id: z.string() });
const looseMarker = z.object({ id: z.string(), marker: z.object({ district: z.string() }) });
const looseList = <T extends z.ZodType>(item: T) =>
  z
    .array(z.unknown())
    .catch([])
    .transform((arr) =>
      arr.map((x) => {
        const r = item.safeParse(x);
        return r.success ? (r.data as z.infer<T>) : null;
      }),
    );
const looseSchema = z.object({
  districts: looseList(looseId),
  education: looseList(looseMarker),
  experience: looseList(looseMarker),
  projects: looseList(looseMarker),
  npcs: looseList(looseId),
  collectibles: looseList(looseId),
  vehicles: looseList(looseId),
  radio: looseList(looseId),
  contact: looseList(looseId),
});

/**
 * Cross-field problems in a raw (possibly invalid) file. Items that fail basic validation
 * are skipped here; their own errors are reported by the main schema.
 */
export function referenceIssues(raw: unknown): Array<{ path: string; message: string }> {
  const parsed = looseSchema.safeParse(raw);
  if (!parsed.success) return [];
  return crossChecks(parsed.data).map((i) => ({
    path: i.path.map((p, idx) => (typeof p === 'number' ? `[${p}]` : idx ? `.${p}` : p)).join(''),
    message: i.message,
  }));
}

export type Portfolio = z.infer<typeof portfolioSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type District = z.infer<typeof districtSchema>;
export type Education = z.infer<typeof educationSchema>;
export type Experience = z.infer<typeof experienceSchema>;
export type Project = z.infer<typeof projectSchema>;
export type SkillGroup = z.infer<typeof skillGroupSchema>;
export type Npc = z.infer<typeof npcSchema>;
export type Collectible = z.infer<typeof collectibleSchema>;
export type Vehicle = z.infer<typeof vehicleSchema>;
export type Quality = z.infer<typeof qualitySchema>;
export type Sounds = z.infer<typeof soundsSchema>;
export type Vec3 = z.infer<typeof vec3>;
