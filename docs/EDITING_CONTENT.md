# Editing your portfolio content

Everything on the site — your profile, jobs, projects, the city's districts, NPCs, colours, even the loading-screen tips — comes from one file:

```
public/data/portfolio.json
```

Edit it, save, and reload the page. There is no code to change. Adding a project to the file automatically gives it a mission marker in the city, a blip on the minimap and map, an entry in the map legend and a card in the simple (recruiter) view.

If something in the file is wrong, the site shows a list of the bad fields instead of a blank page — for example `projects[2].marker.district: unknown district "dock"`. Fix those and reload.

## Contents

1. [Working on the file](#1-working-on-the-file)
2. [How coordinates work](#2-how-coordinates-work)
3. [Where to put images, models and other files](#3-where-to-put-images-models-and-other-files)
4. [Common tasks](#4-common-tasks)
5. [Field reference](#5-field-reference)
6. [3D models](#6-3d-models)
7. [Sounds and radio](#7-sounds-and-radio)
8. [Troubleshooting](#8-troubleshooting)

---

## 1. Working on the file

- Run the site locally with `npm run dev` and open http://localhost:5173. Saving the JSON and reloading shows your change.
- The file is strict JSON: double quotes around text, commas between items, **no comma after the last item** in a list, no comments.
- Text fields can be left as `""` and lists as `[]`. Empty things are simply hidden (no empty gallery, no blank button).
- To try changes without touching the real file, copy it to `public/data/test.json` and open http://localhost:5173/?data=/data/test.json (this only works in `npm run dev`).
- Your visitors' progress (completed missions, collected items, settings) is stored in their browser under each item's `id`. Changing an `id` resets that item's progress.

## 2. How coordinates work

Positions are `[x, y, z]` in metres (one unit is about one metre).

- `y` is height. Use `0` for things standing on the ground.
- `x` runs west (negative) to east (positive).
- `z` runs north (negative) to south (positive). The camera starts out looking north.
- The city is a square `world.worldSize` wide, centred on `[0, 0, 0]`. With the default `200`, everything must stay between −100 and 100 on `x` and `z` (invisible walls stop the player at the edge).

**Districts** have a `position` (their centre) and a `radius`. **Mission markers** don't use absolute coordinates — they're placed relative to a district: `"marker": { "district": "projects", "offset": [-12, 0, -6] }` means "12 m west and 6 m north of The Docks' centre". Keep offsets inside the district's radius, and at least ~8 m apart so markers don't overlap.

**Rotations** (`rotationY`) are in radians around the vertical axis: `0` faces north, `1.57` faces west, `3.14` faces south, `-1.57` faces east.

**Finding coordinates:** in `npm run dev`, press the backtick key (`` ` ``) in the city. A debug box shows your current position, the district you're in and a **copy** button that copies `[x, 0, z]` ready to paste into the JSON. Walk to where you want something and copy.

Roads, buildings, trees and other props are generated automatically from your districts. They keep clear of mission markers, NPCs, collectibles, cars and the spawn point, so you never need to place them.

## 3. Where to put images, models and other files

Put files in `public/` and refer to them with a path starting with `/` (leave out `public`):

| Kind                                                             | Folder           | Example path in JSON          |
| ---------------------------------------------------------------- | ---------------- | ----------------------------- |
| Images (portrait, logos, screenshots, loading art, social image) | `public/images/` | `/images/projects/chat-1.jpg` |
| Videos (project demos, billboards)                               | `public/videos/` | `/videos/chat-demo.mp4`       |
| 3D models (avatar, NPCs, car)                                    | `public/models/` | `/models/player.glb`          |
| Audio (sound effects, radio tracks)                              | `public/audio/`  | `/audio/lofi-1.mp3`           |
| Downloads (résumé PDF)                                           | `public/files/`  | `/files/resume.pdf`           |

Anything you name in the JSON but haven't added yet is skipped quietly: no broken images, no 404s, the résumé button is hidden, the avatar stays a capsule. Add the file later and it just appears.

Tips:

- Images: JPG or WebP, around 1600 px wide is plenty. The social preview image (`meta.ogImage`) should be 1200 × 630.
- Videos: MP4 (H.264), short loops, ideally under 5 MB. They play muted.
- Keep the whole `public/` folder small; the first visit should download well under 15 MB.

## 4. Common tasks

### Add a project

Copy an existing entry in `"projects"`, give it a new `id`, and edit the text. Choose where its marker goes:

```json
{
  "id": "url-shortener",
  "name": "URL Shortener",
  "missionTitle": "Short Circuit",
  "summary": "A tiny, fast link shortener.",
  "description": "Two or three sentences about what it is and how it works.",
  "problem": "What problem it solved.",
  "impact": "Numbers or outcome.",
  "tech": ["Go", "Redis"],
  "media": [
    { "type": "image", "src": "/images/projects/shortener.jpg", "alt": "Dashboard screenshot" }
  ],
  "links": [{ "label": "Code", "url": "https://github.com/you/shortener" }],
  "featured": true,
  "billboard": true,
  "marker": { "district": "projects", "offset": [0, 0, 12] }
}
```

`billboard: true` also puts it on a roadside billboard (up to 8 billboards). With no `media`, the billboard shows a generated poster with the title and summary.

### Add a job

Copy an entry in `"experience"`, change the `id`, and place its `marker` in your work district (`"district": "work"` in the default file). Dates use `"2024-03"` (shown as "Mar 2024"), `"2024"`, or `"present"`.

### Add education

Same pattern in `"education"`, with the marker in the education district.

### Add or move a district

Each district needs a unique `id`, a `name`, a `section` (one of `education`, `experience`, `projects`, `skills`, `contact`), a centre `position`, a `radius` and a `themeColor`. The `section` decides how it looks: campus lawns and trees, downtown towers, docks with containers and cranes, beach with palms, or a pier with a Ferris wheel. Roads connect every district to the spawn point automatically.

Keep districts from overlapping (distance between centres greater than the two radii added together) and inside the world edge. If you rename a district's `id`, update every marker that points at it.

Skills and contact districts get one mission marker in their centre automatically (showing your skills and your contact links).

### Add an NPC

```json
{
  "id": "npc-3",
  "name": "Barista",
  "position": [-55, 0, -35],
  "rotationY": 0,
  "dialogue": ["Line one.", "Line two."]
}
```

Visitors press E (or tap) near them to read the lines one at a time. Without a `model`, NPCs appear as simple low-poly people.

### Add a collectible

```json
{
  "id": "col-hackathon",
  "name": "Hackathon Trophy",
  "description": "Won X in 2023.",
  "position": [30, 1, 40]
}
```

They're picked up by walking into them. A `y` of `1` makes them float at waist height.

### Change colours, fonts or time of day

- `theme` holds the colours (used for the UI, neon and the player) and two Google Fonts names: `headingFont` (a bold condensed display face) and `bodyFont`.
- `world.timeOfDay` is `sunrise`, `day`, `sunset` or `night`. Set `world.dayNightCycle` to `true` to cycle through all four every `world.cycleMinutes`.

## 5. Field reference

"Required" fields must be present. Everything else can be left out or empty.

### `$schemaVersion`

Always `1`.

### `meta` — page title and link previews

| Field         | Required | Description                               |
| ------------- | -------- | ----------------------------------------- |
| `siteTitle`   | yes      | Browser tab title and link-preview title. |
| `description` |          | Search/link-preview description.          |
| `ogImage`     |          | Social preview image (1200 × 630).        |
| `favicon`     |          | Tab icon (PNG or SVG).                    |

These are written into the HTML when the site is built, so link previews work without JavaScript. Set the `SITE_URL` environment variable on your host (for example `https://yourname.dev`) to get full-URL preview images.

### `profile`

| Field         | Required | Description                                                 |
| ------------- | -------- | ----------------------------------------------------------- |
| `name`        | yes      | Your name (loading screen, simple view, stats).             |
| `title`       |          | Job title line.                                             |
| `tagline`     |          | One-line summary.                                           |
| `location`    |          | City, country.                                              |
| `bio`         |          | Two or three sentences (contact card, simple view).         |
| `portrait`    |          | Photo shown in the simple view.                             |
| `resumeUrl`   |          | Résumé PDF, e.g. `/files/resume.pdf` (or an external link). |
| `avatarModel` |          | Your 3D avatar (see [3D models](#6-3d-models)).             |

### `contact` — list

| Field   | Required | Description                                                                  |
| ------- | -------- | ---------------------------------------------------------------------------- |
| `id`    | yes      | Unique id.                                                                   |
| `label` | yes      | e.g. `Email`, `LinkedIn`.                                                    |
| `value` | yes      | What's shown, e.g. `you@example.com`.                                        |
| `url`   | yes      | `mailto:…`, `https://…` or `tel:…`. Other link types are ignored for safety. |
| `icon`  |          | One of the [icon names](#icon-names).                                        |

### `districts` — list (at least one)

| Field         | Required | Description                                                                    |
| ------------- | -------- | ------------------------------------------------------------------------------ |
| `id`          | yes      | Unique id that markers refer to.                                               |
| `name`        | yes      | Shown when entering the district and on the map.                               |
| `section`     | yes      | `education`, `experience`, `projects`, `skills` or `contact` — picks the look. |
| `position`    | yes      | Centre `[x, 0, z]`.                                                            |
| `radius`      | yes      | Size in metres (15–30 works well).                                             |
| `themeColor`  | yes      | Hex colour, e.g. `#F6AD55` (ring, markers, blips, signs).                      |
| `blipIcon`    |          | [Icon name](#icon-names) for markers and map blips.                            |
| `description` |          | Subtitle under the district name.                                              |

### `education` — list

| Field             | Required | Description                                            |
| ----------------- | -------- | ------------------------------------------------------ |
| `id`              | yes      | Unique across education, experience and projects.      |
| `institution`     | yes      | School or university.                                  |
| `degree`, `grade` |          | Shown under the title.                                 |
| `start`, `end`    |          | `2019`, `2019-08` or `present`.                        |
| `highlights`      |          | List of short lines.                                   |
| `marker`          | yes      | `{ "district": "<district id>", "offset": [x, 0, z] }` |

### `experience` — list

| Field              | Required | Description                                       |
| ------------------ | -------- | ------------------------------------------------- |
| `id`               | yes      | Unique across education, experience and projects. |
| `company`          | yes      | Card title.                                       |
| `role`, `location` |          | Shown under the title.                            |
| `start`, `end`     |          | `2023-10`, `2023` or `present`.                   |
| `logo`             |          | Small square logo image.                          |
| `summary`          |          | One line.                                         |
| `highlights`       |          | List of achievements.                             |
| `tech`             |          | List of technologies (chips).                     |
| `marker`           | yes      | Where the mission marker goes.                    |

### `projects` — list

| Field                    | Required | Description                                                                                                 |
| ------------------------ | -------- | ----------------------------------------------------------------------------------------------------------- |
| `id`                     | yes      | Unique across education, experience and projects.                                                           |
| `name`                   | yes      | Project name.                                                                                               |
| `missionTitle`           |          | Game-style title shown on the marker prompt, card and billboard (falls back to `name`).                     |
| `summary`, `description` |          | Short line, then a few sentences.                                                                           |
| `problem`, `impact`      |          | Shown as two highlighted boxes.                                                                             |
| `tech`                   |          | List of technologies.                                                                                       |
| `media`                  |          | List of `{ "type": "image" or "video", "src": "/…", "alt": "…" }`. The first item is used on the billboard. |
| `links`                  |          | List of `{ "label": "Live", "url": "https://…" }`.                                                          |
| `featured`               |          | `true` lists it first in the simple view.                                                                   |
| `billboard`              |          | `true` gives it a roadside billboard.                                                                       |
| `marker`                 | yes      | Where the mission marker goes.                                                                              |

### `skills` — list of groups

Each group is `{ "category": "Languages", "items": [{ "name": "Python", "level": 9 }] }`. `level` is 0–10 and drives the stat bars.

### `stats` — stats screen (Tab)

| Field         | Description                                                                                |
| ------------- | ------------------------------------------------------------------------------------------ |
| `wantedLevel` | 0–5 stars. `0` hides them.                                                                 |
| `wantedLabel` | Text under the stars.                                                                      |
| `customStats` | List of `{ "label": "…", "value": "…" }` headline numbers (also shown in the simple view). |

### `npcs` — list

| Field       | Required | Description                                                                    |
| ----------- | -------- | ------------------------------------------------------------------------------ |
| `id`        | yes      | Unique id.                                                                     |
| `name`      | yes      | Shown in the prompt and dialogue box.                                          |
| `position`  | yes      | `[x, 0, z]`.                                                                   |
| `rotationY` |          | Direction they face when you're not nearby (they turn towards you when close). |
| `dialogue`  |          | Lines shown one at a time. No lines = can't be talked to.                      |
| `model`     |          | Optional character model.                                                      |

### `collectibles` — list

| Field         | Required | Description                 |
| ------------- | -------- | --------------------------- |
| `id`          | yes      | Unique id.                  |
| `name`        | yes      | Toast title when picked up. |
| `description` |          | Toast text.                 |
| `position`    | yes      | `[x, height, z]`.           |

### `vehicles` — list

| Field       | Required | Description                                                               |
| ----------- | -------- | ------------------------------------------------------------------------- |
| `id`        | yes      | Unique id.                                                                |
| `spawn`     | yes      | Where it's parked, `[x, 0, z]`. Keep it on open ground.                   |
| `rotationY` |          | Direction it faces.                                                       |
| `model`     |          | Optional car model; otherwise a built-in sports car in your theme colour. |

### `radio` — list of stations

`{ "id": "lofi", "name": "Lo-Fi FM", "tracks": ["/audio/lofi-1.mp3"] }`. Stations with no existing track files are skipped. See [Sounds and radio](#7-sounds-and-radio).

### `sounds` — optional sound files

| Field           | Replaces                               |
| --------------- | -------------------------------------- |
| `ambient`       | The city background hum (loops).       |
| `footstep`      | Footsteps.                             |
| `click`         | UI clicks.                             |
| `missionPassed` | The "mission passed" sting.            |
| `pickup`        | Collectible pickup.                    |
| `engine`        | Car engine loop (pitch follows speed). |

### `loadingScreen`

| Field     | Description                                                                              |
| --------- | ---------------------------------------------------------------------------------------- |
| `artwork` | List of full-screen images, shown one after another with a slow pan. Empty = a gradient. |
| `tips`    | List of lines that rotate while loading.                                                 |

### `ui` — interface text

| Field                  | Description                                                           |
| ---------------------- | --------------------------------------------------------------------- |
| `missionPassedText`    | Big banner text (default `MISSION PASSED`).                           |
| `missionPassedSubtext` | Line under it.                                                        |
| `recruiterModeLabel`   | Label for the link to the simple view.                                |
| `controlsHint`         | Keyboard hint shown briefly after entering (hidden on touch devices). |

### `world`

| Field                    | Description                                                                          |
| ------------------------ | ------------------------------------------------------------------------------------ |
| `spawnPoint`             | Where the player starts; also the central plaza that roads lead from.                |
| `spawnRotationY`         | Starting direction.                                                                  |
| `timeOfDay`              | `sunrise`, `day`, `sunset` or `night`.                                               |
| `dayNightCycle`          | `true` to cycle through the times of day.                                            |
| `cycleMinutes`           | Length of a full cycle.                                                              |
| `fogColor`, `fogDensity` | Fog colour and thickness (0.005–0.012 looks good; ignored for colour while cycling). |
| `worldSize`              | Width of the playable square in metres.                                              |
| `minimapImage`           | Not used at the moment — the minimap is drawn from the city layout.                  |

### `theme`

| Field                            | Description                                       |
| -------------------------------- | ------------------------------------------------- |
| `primary`, `secondary`, `accent` | Main UI and neon colours (hex).                   |
| `background`, `text`             | Page background and text colour.                  |
| `headingFont`, `bodyFont`        | Google Fonts family names, e.g. `Anton`, `Inter`. |

### `settings` — defaults for new visitors

| Field                  | Description                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------------- |
| `defaultQuality`       | `auto` (recommended), `low`, `medium` or `high`. Auto picks by device and steps down if the frame rate drops. |
| `enableSound`          | Sound on by default.                                                                                          |
| `defaultVolume`        | 0–1.                                                                                                          |
| `enablePostProcessing` | Glow, vignette and colour grading. `false` turns them off for everyone.                                       |
| `showFps`              | Reserved; not used at the moment.                                                                             |

Visitors can change quality, sound and volume themselves; their choice is remembered.

### Icon names

`graduation-cap`, `briefcase`, `wrench`, `dumbbell`, `phone`, `mail`, `linkedin`, `github`, `code`, `link`, `file`, `check`, `circle`, `star`, `map-pin`, `external`, `close`. Unknown names show a circle.

## 6. 3D models

Models are optional. Without them the site uses built-in placeholders.

- **Format:** `.glb` (binary glTF). Export from Blender, or download from Mixamo / Quaternius / Kenney (check each licence and add it to `CREDITS.md`).
- **Avatar (`profile.avatarModel`):** a rigged character with animation clips. Clips are matched by name: one containing `idle` (or `stand`), `walk`, `run` (or `jog`/`sprint`), and optionally `jump`. Mixamo exports work. The model is scaled to about 1.75 m automatically, so the export size doesn't matter.
- **NPCs (`npcs[].model`):** same as the avatar; only the idle clip is played.
- **Car (`vehicles[].model`):** any car model; it's scaled to about 4.4 m long and centred automatically. It should face along its length.
- **Optimise before deploying:** run `npm run optimize:models`. It compresses every model in `public/models/` (Meshopt geometry, KTX2 textures if [`toktx`](https://github.com/KhronosGroup/KTX-Software) is installed, otherwise WebP) and keeps your originals in `assets-src/models/`. Typical savings are 50–80 %.

## 7. Sounds and radio

The game has sound with no audio files at all: footsteps, clicks, the mission sting, pickups, the engine and a soft city hum are generated in the browser. To use your own, add files and list them in `sounds` (MP3 or OGG, short and normalised).

Radio stations play their `tracks` in order and loop. Press Q / R to change station (or get in the car, which tunes in automatically). Use music you have the rights to publish, and list it in `CREDITS.md`.

Audio stays silent until the visitor's first click or key press (browsers require this), and there's always a mute button at the top of the screen.

## 8. Troubleshooting

| You see                                  | Fix                                                                                                                               |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| "portfolio.json is not valid JSON"       | A missing or extra comma or quote. The message says roughly where; an online JSON validator helps.                                |
| A red list of fields                     | Each line names the field and the problem. `unknown district` means a marker points at a district `id` that doesn't exist.        |
| An image, model or résumé doesn't appear | Check the path starts with `/`, matches the file name exactly (case matters on most hosts) and that the file is inside `public/`. |
| A marker sits inside a building          | Move its `offset`, or make the district `radius` larger; buildings are regenerated around markers.                                |
| The car spawns somewhere awkward         | Move `vehicles[].spawn` onto open ground, e.g. near the spawn plaza.                                                              |
| Changes don't show after deploying       | Your host may cache `portfolio.json`; the included `vercel.json` tells Vercel to revalidate it on every visit.                    |
