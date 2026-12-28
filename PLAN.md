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
- [x] M5 Whisper Forest and Root Hollow, Dark Lighthouse and Endless Stair, both endings
- [x] M6 Menus, tutorial, balance, performance, polish

After each milestone: type check, unit tests, browser playtest with screenshots, fixes, local commit.

## The second voyage: big extension (in progress)

Side content only: the main story and its balance stay as they are. New work is tested in the desktop window
(the game is played as a Windows app, not in a browser).

- [x] E1 Lock-on, aim help, vibration, gamepad remapping, tabbed settings, three save slots
- [x] E2 Harpoon style, 5 new weapons, 3 armours, Hunt skill tree, level cap 40
- [x] E3 Forge: tempers, armour upgrades, smelting, new special orders
- State of E4 when work stopped: both enemy families and bosses exist (`src/data/enemies/ice.ts`, `deep.ts`) with models,
  colours and sounds, but no place uses them yet and nobody has looked at them on screen. Next: Ukrainian for their names and
  boss lines (the i18n test fails until then), themes, then the four levels, `yrsa`/`ilvane` flags, music.
  `tools/window.mjs` (screenshots from the desktop window) is written but has not been run yet.
- [ ] E4 Places: `gullrock` (hub, ferry from Saltmere jetty, needs flag `captain`), `reach` The White Reach (needs `mother`),
      `icehold` (boss Yrsa, flag `yrsa`), `vael` Vael, the Sunken City (boss Queen Ilvane, flag `ilvane`).
      Themes ice and sunken. Enemy families: ice (rime crab, frozen whaler, ice hound, frost wight) and deep (acolyte, choir guard, jelly, templar).
      They must drop `rimeiron`, `whalebone`, `blackpearl`; bosses `rimeheart`, `choirbell`. Chests: `rimecoat`, `choirplate`.
      New exits go FIRST in the village `exits` list, because the test bot leaves by the last one.
- [ ] E5 People: Hesk (ferry), Ansa (animals), Corvin Dace (scholar), Brannagh (pit-master), Ketil (old whaler), about 6 quests
- [ ] E6 Companion: `src/data/pets.ts` and the profile fields `pets`, `companion` exist; the sim, models and menu do not yet
- [ ] E7 Boss rush, endless survival (best results in `records`), New Game+ (`cycle`: keeps gear, resets the story, tougher enemies, one more move per main boss)
- [ ] E8 Bestiary (`bestiary`), about 24 achievements (`deeds`), as pack tabs
- [ ] E9 Ukrainian for all of it (`src/data/ukMore.ts`), tests, balance, README and DECISIONS
- [ ] E10 Desktop build: `npm run desktop:build`, then `node tools/desktop-check.mjs`
