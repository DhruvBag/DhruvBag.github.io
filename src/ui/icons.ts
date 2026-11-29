/**
 * Original stroke icons on a 24×24 grid. JSON fields like `blipIcon` and contact `icon`
 * pick from these names; unknown names fall back to `circle`.
 * Shared by DOM (<Icon>) and 3D (canvas textures via Path2D).
 */
export const ICON_PATHS = {
  'graduation-cap': 'M2 9l10-5 10 5-10 5z M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5 M22 9v6',
  briefcase: 'M3 8h18v11H3z M8 8V5h8v3 M3 13h18',
  wrench: 'M15 3a5 5 0 0 0-4.6 6.9L3 17.3 6.7 21l7.4-7.4A5 5 0 0 0 21 9l-3 1-3-3 1-3z',
  dumbbell: 'M6 7v10 M18 7v10 M3 9v6 M21 9v6 M6 12h12',
  phone: 'M7 2h10v20H7z M11 18h2',
  mail: 'M3 5h18v14H3z M3 6l9 7 9-7',
  linkedin:
    'M4 4h16v16H4z M8 10v6 M8 7v.01 M12 16v-6 M12 12.5c0-1.5 1-2.5 2.5-2.5S17 11 17 12.5V16',
  github: 'M8 7l-5 5 5 5 M16 7l5 5-5 5',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1 M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  file: 'M6 2h8l4 4v16H6z M14 2v4h4 M9 12h6 M9 16h6',
  check: 'M5 12l5 5 9-10',
  circle: 'M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16z',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  close: 'M6 6l12 12 M18 6L6 18',
  'map-pin':
    'M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z M12 7.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 1 0 0-5z',
  external: 'M14 4h6v6 M20 4l-9 9 M18 14v6H4V6h6',
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function iconPath(name: string): string {
  return name in ICON_PATHS ? ICON_PATHS[name as IconName] : ICON_PATHS.circle;
}
