/**
 * Which files exist under public/, from /asset-manifest.json (see vite-plugins/assetManifest.js).
 * Lets the app skip optional assets that portfolio.json names but that haven't been added
 * yet, without requesting them and logging 404s.
 * If the manifest can't be loaded, everything is assumed to exist (old behaviour).
 */

let manifest: Set<string> | null = null;

export async function loadAssetManifest(): Promise<void> {
  try {
    const res = await fetch('/asset-manifest.json');
    if (!res.ok) return;
    const list: unknown = await res.json();
    if (Array.isArray(list))
      manifest = new Set(list.filter((x): x is string => typeof x === 'string'));
  } catch {
    manifest = null;
  }
}

/** True for external URLs and for site paths that exist (or when the manifest is unavailable). */
export function assetExists(path: string | undefined | null): path is string {
  if (!path) return false;
  if (!path.startsWith('/') || path.startsWith('//')) return true;
  if (!manifest) return true;
  return manifest.has(decodeURI(path.split(/[?#]/)[0] ?? path));
}

/** Returns the path if the asset exists, otherwise undefined. */
export function existingAsset(path: string | undefined | null): string | undefined {
  return assetExists(path) ? path : undefined;
}
