import type { Portfolio } from './schema';
import { asset, assetOpt } from '../utils/asset';

/**
 * Prefix every local path that comes from portfolio.json with the site's base path, once,
 * right after loading. Content keeps simple paths like "/models/car.glb"; components get
 * URLs that work under any base (e.g. "/portfolio/models/car.glb").
 * Done here rather than in the Zod schema because the schema also runs under Node in CI
 * (scripts/validate-content.ts), where import.meta.env is not available.
 */
export function withBasePaths(data: Portfolio): Portfolio {
  const sounds = Object.fromEntries(
    Object.entries(data.sounds).map(([k, v]) => [k, assetOpt(v)]),
  ) as Portfolio['sounds'];

  return {
    ...data,
    meta: {
      ...data.meta,
      ogImage: assetOpt(data.meta.ogImage),
      favicon: assetOpt(data.meta.favicon),
    },
    profile: {
      ...data.profile,
      avatarModel: assetOpt(data.profile.avatarModel),
      portrait: assetOpt(data.profile.portrait),
      resumeUrl: assetOpt(data.profile.resumeUrl),
    },
    contact: data.contact.map((c) => ({ ...c, url: asset(c.url) })),
    experience: data.experience.map((x) => ({ ...x, logo: assetOpt(x.logo) })),
    projects: data.projects.map((p) => ({
      ...p,
      media: p.media.map((m) => ({ ...m, src: asset(m.src) })),
      links: p.links.map((l) => ({ ...l, url: asset(l.url) })),
    })),
    npcs: data.npcs.map((n) => ({ ...n, model: assetOpt(n.model) })),
    vehicles: data.vehicles.map((v) => ({ ...v, model: assetOpt(v.model) })),
    radio: data.radio.map((r) => ({ ...r, tracks: r.tracks.map(asset) })),
    sounds,
    loadingScreen: { ...data.loadingScreen, artwork: data.loadingScreen.artwork.map(asset) },
    world: { ...data.world, minimapImage: assetOpt(data.world.minimapImage) },
  };
}
