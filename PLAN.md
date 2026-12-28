# Ashen Tide: plan

A single-player 2.5D action RPG. TypeScript (strict), Vite, Three.js. No server, no downloaded assets.

## Architecture

```
src/
  core/     math, seeded random numbers, small helpers
  data/     all content: weapons, attacks, enemies, items, skills, runes, armor, levels, dialogue
  sim/      game rules. Imports nothing from three.js or the DOM, so it runs in Node for tests
  render/   three.js view of the sim: models, animation, terrain, effects, camera, post-processing
  audio/    Web Audio synthesis for effects and music
  ui/       HUD and menus in plain DOM
  input/    keyboard, mouse and gamepad turned into one PlayerInput struct
  debug/    debug menu and the autoplay bot used by tests
tests/unit  Vitest: rules, data validation, headless playthrough
tests/e2e   Playwright: real-browser checks and screenshots
```

Key rules:

1. **The sim owns the truth.** `World.step(dt, input)` runs at a fixed 120 Hz. The renderer reads it and
   interpolates between the last two steps, so 60, 144 and 180 Hz screens all look smooth.
2. **The sim talks through events.** Hits, parries, deaths and pickups are queued as plain objects. Rendering,
   audio and UI react to them and never change the rules.
3. **Content is data.** Enemy moves are lists of beats (wind-up, shape, damage, spawns). Bosses use the same format.
4. **Levels are distance fields.** A level lists circles, paths and rectangles. They become a signed distance
   field used for collision, line of sight, navigation, terrain, water foam and the map.
5. **Models sit behind `ModelProvider`.** The procedural models can be replaced with GLTF files in one place.

## Milestones

- [x] M1 Camera, movement, longsword combat in a test arena
- [x] M2 Driftwood Shore and Wrecked Galleon, start to Drowned Captain
- [x] M3 Inventory, forge, runes, skill trees, village, saving
- [x] M4 Twin blades and greatsword
- [ ] M5 Whisper Forest and Root Hollow, Dark Lighthouse and Endless Stair, both endings
- [ ] M6 Menus, tutorial, balance, performance, polish

After each milestone: type check, unit tests, browser playtest with screenshots, fixes, local commit.
