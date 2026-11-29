import { create } from 'zustand';
import type { Quality, Vec3 } from '../data/schema';
import { isStringArray, readJSON, writeJSON } from './persist';
import { isMobileDevice, resolveQuality } from '../utils/device';

export type QualityTier = Exclude<Quality, 'auto'>;

/**
 * Per-frame player data lives outside React state so 60 Hz updates never trigger re-renders.
 * HUD widgets (debug overlay, minimap) read it inside requestAnimationFrame / useFrame.
 */
export const playerRuntime = {
  position: [0, 0, 0] as Vec3,
  /** Facing angle in radians around +Y (0 = facing -Z / "north"). */
  yaw: 0,
  /** Camera orbit yaw, used for camera-relative movement and minimap rotation. */
  cameraYaw: 0,
  speed: 0,
  grounded: true,
};

/** Something the player can press E on. Phase 7 adds the car. */
export interface Interactable {
  kind: 'mission' | 'npc' | 'vehicle';
  id: string;
  label: string;
}

const COMPLETED_KEY = 'completedMissions';
const COLLECTED_KEY = 'collectibles';
const SETTINGS_KEY = 'settings';

export type Overlay = 'none' | 'map' | 'phone' | 'stats' | 'pause';

export interface Waypoint {
  x: number;
  z: number;
  label: string;
  color?: string;
}

export interface Settings {
  quality: Quality;
  sound: boolean;
  volume: number;
  /** true: minimap rotates with the camera; false: north-up. */
  minimapRotate: boolean;
}

export interface Toast {
  id: number;
  title: string;
  body?: string;
}

const isSettingsPatch = (v: unknown): v is Partial<Settings> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

/** Only keep persisted values with the right type, so a stale/corrupt entry can't break the app. */
function sanitizeSettings(patch: Partial<Settings>): Partial<Settings> {
  const out: Partial<Settings> = {};
  if (['auto', 'low', 'medium', 'high'].includes(patch.quality as string))
    out.quality = patch.quality;
  if (typeof patch.sound === 'boolean') out.sound = patch.sound;
  if (typeof patch.volume === 'number' && patch.volume >= 0 && patch.volume <= 1)
    out.volume = patch.volume;
  if (typeof patch.minimapRotate === 'boolean') out.minimapRotate = patch.minimapRotate;
  return out;
}

let toastId = 0;

interface GameStore {
  debugOpen: boolean;
  /** Pending teleport target; the player consumes and clears it. */
  teleportTo: Vec3 | null;
  /** Fast-travel request: the Fader fades out, teleports, fades back in. */
  travelTo: Vec3 | null;

  activeMissionId: string | null;
  completedMissions: string[];
  /** Nearest interactable in range, or null. */
  nearby: Interactable | null;
  currentDistrictId: string | null;
  /** Set when a mission is completed for the first time; `key` re-triggers the banner. */
  missionPassed: { id: string; key: number } | null;

  /** False until the visitor presses "Enter the City" on the loading screen. */
  entered: boolean;
  /** Touch UI (joystick, buttons) instead of keyboard hints. */
  touch: boolean;
  autoWalk: boolean;
  overlay: Overlay;
  waypoint: Waypoint | null;
  collected: string[];
  /** Id of the vehicle being driven, or null on foot. */
  drivingVehicleId: string | null;
  /** Open NPC conversation: which NPC and which line is showing. */
  dialogue: { npcId: string; line: number } | null;
  /** Index into the playable radio stations; -1 = off. */
  radioStation: number;
  /** Bumped on every station change so the name flashes even when re-selecting. */
  radioFlash: number;
  selfie: boolean;
  settings: Settings;
  /** Tier used when settings.quality is "auto"; stepped by the performance monitor. */
  autoTier: QualityTier;
  toasts: Toast[];

  toggleDebug: () => void;
  teleport: (to: Vec3) => void;
  clearTeleport: () => void;
  fastTravel: (to: Vec3) => void;
  clearTravel: () => void;

  openMission: (id: string) => void;
  closeMission: () => void;
  setNearby: (n: Interactable | null) => void;
  setCurrentDistrict: (id: string | null) => void;
  clearMissionPassed: () => void;
  resetProgress: () => void;

  enter: () => void;
  setTouch: (touch: boolean) => void;
  setAutoWalk: (on: boolean) => void;
  collect: (id: string) => boolean;
  enterVehicle: (id: string) => void;
  exitVehicle: () => void;
  openDialogue: (npcId: string) => void;
  /** Advance to the next line; closes after the last one (`lineCount`). */
  advanceDialogue: (lineCount: number) => void;
  closeDialogue: () => void;
  setRadioStation: (index: number) => void;
  setOverlay: (o: Overlay) => void;
  toggleOverlay: (o: Exclude<Overlay, 'none'>) => void;
  setWaypoint: (w: Waypoint | null) => void;
  setSelfie: (on: boolean) => void;
  /** Apply JSON defaults, then any values the visitor saved earlier. */
  initSettings: (defaults: Settings) => void;
  updateSettings: (patch: Partial<Settings>) => void;
  /** Move the auto tier down (-1) or up (+1), capped at what this device starts with. */
  stepAutoTier: (dir: 1 | -1) => void;
  pushToast: (t: Omit<Toast, 'id'>) => void;
  dismissToast: (id: number) => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  debugOpen: false,
  teleportTo: null,
  travelTo: null,

  activeMissionId: null,
  completedMissions: readJSON(COMPLETED_KEY, [], isStringArray),
  nearby: null,
  currentDistrictId: null,
  missionPassed: null,

  entered: false,
  touch: false,
  autoWalk: false,
  overlay: 'none',
  waypoint: null,
  collected: readJSON(COLLECTED_KEY, [], isStringArray),
  drivingVehicleId: null,
  dialogue: null,
  radioStation: -1,
  radioFlash: 0,
  selfie: false,
  settings: { quality: 'auto', sound: true, volume: 0.6, minimapRotate: true },
  autoTier: resolveQuality('auto'),
  toasts: [],

  toggleDebug: () => set((s) => ({ debugOpen: !s.debugOpen })),
  teleport: (teleportTo) => set({ teleportTo }),
  clearTeleport: () => set({ teleportTo: null }),
  fastTravel: (travelTo) => set({ travelTo, overlay: 'none', selfie: false }),
  clearTravel: () => set({ travelTo: null }),

  openMission: (id) => set({ activeMissionId: id, overlay: 'none' }),
  closeMission: () => {
    const { activeMissionId: id, completedMissions } = get();
    if (!id) return;
    if (completedMissions.includes(id)) {
      set({ activeMissionId: null });
      return;
    }
    const next = [...completedMissions, id];
    writeJSON(COMPLETED_KEY, next);
    set({ activeMissionId: null, completedMissions: next, missionPassed: { id, key: Date.now() } });
  },
  setNearby: (nearby) => {
    const cur = get().nearby;
    if (cur?.id === nearby?.id && cur?.kind === nearby?.kind) return;
    set({ nearby });
  },
  setCurrentDistrict: (currentDistrictId) => {
    if (get().currentDistrictId !== currentDistrictId) set({ currentDistrictId });
  },
  clearMissionPassed: () => set({ missionPassed: null }),
  resetProgress: () => {
    writeJSON(COMPLETED_KEY, []);
    writeJSON(COLLECTED_KEY, []);
    set({ completedMissions: [], collected: [], missionPassed: null });
  },

  enter: () => set({ entered: true }),
  setTouch: (touch) => set({ touch }),
  setAutoWalk: (autoWalk) => set({ autoWalk }),
  collect: (id) => {
    const { collected } = get();
    if (collected.includes(id)) return false;
    const next = [...collected, id];
    writeJSON(COLLECTED_KEY, next);
    set({ collected: next });
    return true;
  },
  enterVehicle: (drivingVehicleId) => set({ drivingVehicleId, nearby: null, selfie: false }),
  exitVehicle: () => set({ drivingVehicleId: null }),
  openDialogue: (npcId) => set({ dialogue: { npcId, line: 0 } }),
  advanceDialogue: (lineCount) => {
    const d = get().dialogue;
    if (!d) return;
    set({ dialogue: d.line + 1 < lineCount ? { ...d, line: d.line + 1 } : null });
  },
  closeDialogue: () => set({ dialogue: null }),
  setRadioStation: (radioStation) => set((s) => ({ radioStation, radioFlash: s.radioFlash + 1 })),
  setOverlay: (overlay) => set({ overlay }),
  toggleOverlay: (o) => set((s) => ({ overlay: s.overlay === o ? 'none' : o })),
  setWaypoint: (waypoint) => set(waypoint ? { waypoint } : { waypoint, autoWalk: false }),
  setSelfie: (selfie) => set({ selfie }),
  initSettings: (defaults) => {
    const saved = sanitizeSettings(readJSON(SETTINGS_KEY, {}, isSettingsPatch));
    set({ settings: { ...defaults, ...saved } });
  },
  updateSettings: (patch) => {
    const settings = { ...get().settings, ...patch };
    writeJSON(SETTINGS_KEY, settings);
    set({ settings });
  },
  stepAutoTier: (dir) => {
    const order: QualityTier[] = ['low', 'medium', 'high'];
    const max = isMobileDevice() ? 1 : 2; // phones never auto-upgrade past medium
    const i = Math.max(0, Math.min(max, order.indexOf(get().autoTier) + dir));
    const next = order[i] ?? 'low';
    if (next !== get().autoTier) set({ autoTier: next });
  },
  pushToast: (t) => set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id: ++toastId }] })),
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/** True while an overlay owns input (player and camera ignore controls). */
export const selectInputLocked = (s: GameStore): boolean =>
  !s.entered ||
  s.activeMissionId !== null ||
  s.overlay !== 'none' ||
  s.travelTo !== null ||
  s.dialogue !== null;
