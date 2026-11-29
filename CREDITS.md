# Credits

Everything that ships with this site is listed here. When you add an asset, add a row.

## Art, audio and design

| What                                                                            | Source                                                                  | Licence                        |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | ------------------------------ |
| City layout, buildings, props, car, NPC placeholders, Ferris wheel, cranes      | Generated in code (`src/world/`, `src/vehicles/`, `src/interactables/`) | Original, part of this project |
| Sky, water, lit-window and marker shaders                                       | Written for this project                                                | Original                       |
| Icons (`src/ui/icons.ts`)                                                       | Drawn for this project as SVG paths                                     | Original                       |
| Sound effects and ambience (footsteps, clicks, sting, pickup, engine, city hum) | Synthesized at runtime with WebAudio (`src/audio/AudioManager.ts`)      | Original                       |
| Billboard posters                                                               | Rendered at runtime from portfolio content                              | Original                       |
| Fonts: Anton, Inter                                                             | Google Fonts, loaded at runtime                                         | SIL Open Font License 1.1      |

No third-party models, textures, music or sound files are included. The look is inspired by the mood of sunset open-world games; no logos, fonts, artwork, music or character designs from any existing game are used.

Files you add under `public/` (avatar and car models, NPC models, images, videos, audio, résumé) are yours to credit here.

## Software

| Package                                                                            | Licence                                                                             |
| ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| React, React DOM                                                                   | MIT                                                                                 |
| three.js                                                                           | MIT                                                                                 |
| @react-three/fiber, @react-three/drei, @react-three/postprocessing                 | MIT                                                                                 |
| @react-three/rapier                                                                | MIT (per the pmndrs/react-three-rapier repository; the npm package omits the field) |
| Rapier physics (`@dimforge/rapier3d-compat`)                                       | Apache-2.0                                                                          |
| postprocessing                                                                     | Zlib                                                                                |
| Basis Universal transcoder (from three.js, shipped in `/basis/` for KTX2 textures) | Apache-2.0                                                                          |
| Zustand                                                                            | MIT                                                                                 |
| Zod                                                                                | MIT                                                                                 |
| Framer Motion                                                                      | MIT                                                                                 |
| Howler.js                                                                          | MIT                                                                                 |
| Tailwind CSS                                                                       | MIT                                                                                 |
| Vite                                                                               | MIT                                                                                 |

Build-time tools (not shipped): TypeScript, ESLint, Prettier (all MIT or Apache-2.0); `@gltf-transform/cli` (MIT), run on demand by `scripts/optimize-models.sh`.
