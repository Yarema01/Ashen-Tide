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

## The second voyage: big extension (done)

Side content only: the main story and its balance stay as they are. New work is tested in the desktop window
(the game is played as a Windows app, not in a browser).

- [x] E1 Lock-on, aim help, vibration, gamepad remapping, tabbed settings, three save slots
- [x] E2 Harpoon style, 5 new weapons, 3 armours, Hunt skill tree, level cap 40
- [x] E3 Forge: tempers, armour upgrades, smelting, new special orders
- [x] E4 Places: `gullrock` (hub, ferry from Saltmere jetty, needs flag `captain`), `reach` The White Reach (needs `mother`),
      `icehold` (boss Yrsa, flag `yrsa`), `vael` Vael, the Sunken City (needs `yrsa`; boss Queen Ilvane, flag `ilvane`).
      Themes `ice`, `icehold`, `sunken`; a music track each; Ukrainian done. New village exits go FIRST in the `exits` list,
      because the test bot leaves by the last one. Numbers: `SKILL=average SEED=1 npx vitest run --config tools/balance.config.ts tools/voyage.test.ts`
      Screenshots from the desktop window: `npx vite build`, then `node tools/window.mjs <script.mjs> <outDir>`.
- [x] E5 People on Gullrock: `hesk` (ferry), `ilka` (animals; not "Ansa", who is dead in Ruane's quest), `corvin` (scholar),
      `brannagh` (pit-master), `ketil` (old whaler). Quests `sail`, `biscuit`, `brother`, `hounds`, `wager`, `songs`; Ukrainian done.
- E6 Companion: skipped by choice (2026-12-28). `src/data/pets.ts` and the profile fields `pets`, `companion` stay unused.
      Pack Bond only helped companions, so it became First Blood (same id `packBond`). Quests `biscuit` and `hounds` end with a hint that
      the animals like the hero, which also works without companions.
- [x] E7 Brannagh's pit (level `pit`, opens after quest `wager`): boss rush and endless waves, rules in `src/sim/trial.ts`, results in `records`
      (`rush<number of bosses>` in seconds, `survival` in waves). New Game+ ("Sail again" on the ending page and in the pause menu, `cycle`):
      each main boss has one more move (`boss.again`). All numbers are in `src/data/trials.ts`. Ukrainian done.
      Bot check: `SEED=1 npx vitest run --config tools/balance.config.ts tools/again.test.ts`
- [x] E8 Bestiary (`src/data/bestiary.ts`, 26 entries; weak spots after 5 of a kind, bosses after 1) and 24 achievements
      (`src/data/deeds.ts`, rules in `src/sim/deeds.ts`), both as pack tabs. Kills in the pit count. Ukrainian done.
- [x] E9 Balance, texts, tests, docs. New Game+ made harder, boss rush heals 25% (was 40%), Brannagh's champions are three wights.
      `tests/unit/voyages.test.ts` plays the islands and New Game+. Measuring: `ORDER=islands|story|again` with `tools/voyage.test.ts`
- [x] E10 Desktop build: `npm run desktop:build`, then `node tools/desktop-check.mjs`
