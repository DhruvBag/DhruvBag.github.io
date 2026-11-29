import { Color, Vector3 } from 'three';
import type { Portfolio } from '../data/schema';

type TimeOfDay = Portfolio['world']['timeOfDay'];

interface Preset {
  skyTop: string;
  skyHorizon: string;
  skyBottom: string;
  sunColor: string;
  sunIntensity: number;
  /** Degrees above the horizon. */
  sunElevation: number;
  /** Degrees, measured from +Z toward +X. */
  sunAzimuth: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fog: string;
  /** 0–1: how lit the building windows and street lamps are. */
  lights: number;
}

export const PRESETS: Record<TimeOfDay, Preset> = {
  sunrise: {
    skyTop: '#33508f',
    skyHorizon: '#ffb48a',
    skyBottom: '#4a3a55',
    sunColor: '#ffd1a1',
    sunIntensity: 2.2,
    sunElevation: 16,
    sunAzimuth: 115,
    hemiSky: '#ffd8c2',
    hemiGround: '#4a4258',
    hemiIntensity: 1.2,
    fog: '#e9b9a0',
    lights: 0.35,
  },
  day: {
    skyTop: '#2f74d0',
    skyHorizon: '#bfe3ff',
    skyBottom: '#7a8fa8',
    sunColor: '#fff4e0',
    sunIntensity: 3,
    sunElevation: 55,
    sunAzimuth: -30,
    hemiSky: '#d4ebff',
    hemiGround: '#5a5a4a',
    hemiIntensity: 1.3,
    fog: '#bcd6ee',
    lights: 0.08,
  },
  sunset: {
    skyTop: '#23124a',
    skyHorizon: '#ff6f61',
    skyBottom: '#3a2140',
    sunColor: '#ffb070',
    sunIntensity: 2.4,
    sunElevation: 18,
    sunAzimuth: -64,
    hemiSky: '#ffb3a0',
    hemiGround: '#4a3a66',
    hemiIntensity: 1.3,
    fog: '#f4a27a',
    lights: 0.8,
  },
  night: {
    skyTop: '#04050d',
    skyHorizon: '#1d1a45',
    skyBottom: '#0b0a18',
    sunColor: '#8fa6ff',
    sunIntensity: 0.6,
    sunElevation: 35,
    sunAzimuth: 40,
    hemiSky: '#3a3f7a',
    hemiGround: '#0e0b1a',
    hemiIntensity: 0.7,
    fog: '#1a1838',
    lights: 1,
  },
};

const CYCLE: TimeOfDay[] = ['sunrise', 'day', 'sunset', 'night'];

/** Current sky/lighting state, updated every frame by <TimeOfDaySystem>. */
export const skyRuntime = {
  skyTop: new Color(),
  skyHorizon: new Color(),
  skyBottom: new Color(),
  sunColor: new Color(),
  sunIntensity: 1,
  sunDir: new Vector3(0, 1, 0),
  hemiSky: new Color(),
  hemiGround: new Color(),
  hemiIntensity: 1,
  fog: new Color(),
  lights: 0,
};

/** Shared uniform: every building/lamp material reads window brightness from here. */
export const cityLightUniform = { value: 0 };

const tmpA = new Color();
const tmpB = new Color();

function sunDirection(elevationDeg: number, azimuthDeg: number, out: Vector3) {
  const el = (elevationDeg * Math.PI) / 180;
  const az = (azimuthDeg * Math.PI) / 180;
  return out
    .set(Math.cos(el) * Math.sin(az), Math.sin(el), Math.cos(el) * Math.cos(az))
    .normalize();
}

/**
 * Fill skyRuntime for a fixed time of day, or — when the cycle is on — blend between
 * consecutive presets. `fogOverride` (world.fogColor) wins when the cycle is off.
 */
export function updateSky(world: Portfolio['world'], elapsedSeconds: number) {
  let a: Preset = PRESETS[world.timeOfDay];
  let b: Preset = a;
  let t = 0;
  if (world.dayNightCycle) {
    const phase = ((elapsedSeconds / (world.cycleMinutes * 60)) % 1) * CYCLE.length;
    const start = CYCLE.indexOf(world.timeOfDay);
    const i = Math.floor(phase);
    a = PRESETS[CYCLE[(start + i) % CYCLE.length] ?? 'sunset'];
    b = PRESETS[CYCLE[(start + i + 1) % CYCLE.length] ?? 'sunset'];
    t = phase - i;
  }
  const mix = (key: keyof Preset, out: Color) =>
    out.copy(tmpA.set(a[key] as string)).lerp(tmpB.set(b[key] as string), t);
  const lerp = (x: number, y: number) => x + (y - x) * t;

  mix('skyTop', skyRuntime.skyTop);
  mix('skyHorizon', skyRuntime.skyHorizon);
  mix('skyBottom', skyRuntime.skyBottom);
  mix('sunColor', skyRuntime.sunColor);
  mix('hemiSky', skyRuntime.hemiSky);
  mix('hemiGround', skyRuntime.hemiGround);
  if (world.dayNightCycle) mix('fog', skyRuntime.fog);
  else skyRuntime.fog.set(world.fogColor);

  skyRuntime.sunIntensity = lerp(a.sunIntensity, b.sunIntensity);
  skyRuntime.hemiIntensity = lerp(a.hemiIntensity, b.hemiIntensity);
  skyRuntime.lights = lerp(a.lights, b.lights);
  sunDirection(
    lerp(a.sunElevation, b.sunElevation),
    lerp(a.sunAzimuth, b.sunAzimuth),
    skyRuntime.sunDir,
  );
  cityLightUniform.value = skyRuntime.lights;
}
