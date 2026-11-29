# my-portfolio

A personal portfolio you explore as a small, neon, sunset-lit open-world city. Each district holds one section — education, experience, projects, skills, contact — and each job, degree or project is a mission marker you walk into. There's a minimap and full map with GPS, a phone, a stats screen, NPCs, collectibles, billboards, a drivable car, and a plain one-page **Recruiter Mode** at `/simple`.

All content lives in [`public/data/portfolio.json`](public/data/portfolio.json). To change what the site says, see **[docs/EDITING_CONTENT.md](docs/EDITING_CONTENT.md)** — no code changes needed.

## Quick start

Requires Node 20.19+ or 22.12+ (Vite 8's minimum; developed on 22).

```bash
npm install
npm run dev          # http://localhost:5173
npm run build        # static site in dist/
npm run preview      # serve dist/ locally
```

| Script                            | What it does                                                                        |
| --------------------------------- | ----------------------------------------------------------------------------------- |
| `npm run dev`                     | Dev server with hot reload.                                                         |
| `npm run build`                   | Type-check, then build to `dist/`.                                                  |
| `npm run preview`                 | Serve the production build.                                                         |
| `npm run typecheck`               | `tsc -b` only.                                                                      |
| `npm run lint`                    | ESLint (strict TypeScript, no `any`).                                               |
| `npm run format` / `format:check` | Prettier.                                                                           |
| `npm run optimize:models`         | Compress `public/models/*.glb` (see [models](docs/EDITING_CONTENT.md#6-3d-models)). |

The repo's `.npmrc` pins the public npm registry, so installs work even if your global npm config points at a private registry.

## Controls

| Action                            | Keyboard / mouse                                                       | Touch                                    |
| --------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------- |
| Move / run / jump                 | WASD or arrows · Shift · Space                                         | Joystick (left) · RUN · JUMP             |
| Look around                       | Drag · mouse wheel to zoom                                             | Drag the right side                      |
| Interact (missions, NPCs, car)    | E                                                                      | Tap the prompt                           |
| Map / stats / phone / pause       | M · Tab · P or tap ↑ · Esc                                             | Tap minimap · menu button · phone button |
| Car                               | E to enter/exit · W/S throttle and brake · A/D steer · Space handbrake | Joystick · BRAKE · EXIT                  |
| Radio                             | Q / R                                                                  | —                                        |
| Debug position overlay (dev only) | `` ` ``                                                                | —                                        |

## How it's built

- **Vite + React 19 + TypeScript (strict)**, **React Three Fiber** + **drei**, **Rapier** physics, **@react-three/postprocessing**, **Zustand**, **Zod**, **Tailwind CSS 4**, **Framer Motion**, **Howler.js**.
- **Content:** `portfolio.json` is fetched at runtime and validated by the Zod schema in [`src/data/schema.ts`](src/data/schema.ts); TypeScript types are inferred from it. A bad file shows a readable list of field errors.
- **Everything is generated from the JSON:** the road graph, buildings, props, district looks, mission markers ([`src/data/missions.ts`](src/data/missions.ts)) and billboards come from a deterministic layout ([`src/world/layout.ts`](src/world/layout.ts)) shared by the 3D world, minimap, full map and GPS (A* over the road graph).
- **Two experiences, code-split:** the 3D city (`src/Game.tsx`) and Recruiter Mode (`src/recruiter/`) are lazy chunks. `/simple`, browsers without WebGL and `prefers-reduced-motion` get Recruiter Mode and never download three.js, Rapier or any 3D code. Overlays (mission card, map, phone, stats, pause) load on first use.
- **Missing assets are skipped:** a build plugin publishes `/asset-manifest.json` listing `public/`, so optional files named in the JSON (portrait, models, media, résumé, sounds) are only requested if they exist.
- **SEO:** title, description, Open Graph / Twitter tags, JSON-LD and a `<noscript>` summary are written into `index.html` at build time from the JSON ([`vite-plugins/seoFromContent.js`](vite-plugins/seoFromContent.js)). Set `SITE_URL` (the site's origin) for absolute preview URLs; the deploy workflow sets it.

```
src/
  data/          schema, loader, missions, asset manifest
  store/         game, portfolio, loading and quality state
  world/         layout, districts, roads, props, sky/time of day, water, lights
  player/        character controller, follow camera, avatar + animations
  vehicles/      arcade car controller and car
  interactables/ markers, NPCs, collectibles, billboards, interaction system
  nav/           GPS route finding and waypoints
  ui/            HUD, minimap, map, phone, stats, pause, cards, loading screen
  recruiter/     plain accessible one-page portfolio
  audio/         audio manager (synth + files), radio
  effects/       post-processing, automatic quality
vite-plugins/    asset manifest, Basis transcoder, build-time SEO
scripts/         optimize-models.sh
```

## Performance

- Graphics tiers Low / Medium / High, plus **Auto**, which starts from the device type and steps down when the frame rate drops (drei `PerformanceMonitor`). Visitors can override it in Settings.
- Instanced buildings and props, merged road geometry (one reflection pass for the wet streets), a single shadow-casting sun with a tight shadow camera that follows the player, decor hidden at a distance and a cheaper building material far away.
- Wet-road reflections and post-processing are reduced on Medium and off on Low.
- About 1.45 MB of gzipped JavaScript for the 3D city (0.84 MB of it is Rapier's physics WASM); Recruiter Mode is about 110 KB.

## Deploying

The site is a static build in `dist/`. It deploys to **GitHub Pages** automatically: every push to `main` runs [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml), which validates the content, builds and publishes.

**Live URL:** https://dhruvbag.github.io/ (the repo must be named `DhruvBag.github.io` for this root URL).

### One-time setup

1. Repo → **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. The repo must be **public** (GitHub Pages on the free plan).
3. **Base path:** set once, as `BASE_PATH` at the top of the workflow. Use `/` for a `<username>.github.io` repo; for any other repo name use `/<repo>/` (the site is then at `https://<username>.github.io/<repo>/`). Everything else — asset URLs, `/simple`, meta tags — follows from it.

To watch a deploy, open the repo's **Actions** tab → "Deploy to GitHub Pages". The page URL is shown on the finished run's deploy job.

### Updating my site

1. Edit `public/data/portfolio.json` and/or add files under `public/` (see [docs/EDITING_CONTENT.md](docs/EDITING_CONTENT.md)).
2. Commit and push to `main`.
3. The site updates in about 2 minutes.

The build fails safely: before building, CI checks `portfolio.json` against the schema (`npm run validate:content`, which you can also run locally). If the file is invalid, the deploy stops, the live site stays on the last good version, and the failed run lists the bad fields.

### Troubleshooting

| Symptom                                                          | Cause and fix                                                                                                                                                                                                                                                                              |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Blank page, or 404s for `.js` / `.css` files                     | Wrong base path. `BASE_PATH` in the workflow must match the URL: `/` for `<username>.github.io`, `/<repo>/` otherwise.                                                                                                                                                                     |
| A model, image or sound doesn't load                             | The path in `portfolio.json` must start with `/` and match the file name exactly (case-sensitive). Paths are prefixed with the base automatically — never include the repo name yourself. Git LFS files don't work on Pages; commit assets normally (run `npm run optimize:models` first). |
| 404 when refreshing `/simple`                                    | `dist/404.html` is missing. It's created by `scripts/postbuild.mjs` as part of `npm run build`.                                                                                                                                                                                            |
| The old version still shows                                      | Pages' CDN caches for a few minutes. Hard refresh (Cmd/Ctrl + Shift + R) or wait.                                                                                                                                                                                                          |
| Deploy job fails with a permissions or "Pages not enabled" error | Settings → Pages → Source isn't set to **GitHub Actions**, or the repo is private.                                                                                                                                                                                                         |

### Other hosts

**Vercel:** import the repository; [`vercel.json`](vercel.json) sets the build, rewrites and caching. Optionally set `SITE_URL` (the site's origin) for absolute link-preview URLs.

**Netlify or any static host:** build command `npm run build`, publish directory `dist`; unknown paths are handled by the generated `404.html`, or add a `/* /index.html 200` rewrite.

## Credits and licences

See [CREDITS.md](CREDITS.md). No third-party art or audio ships with the site; everything visual and audible is generated in code or supplied by you.
