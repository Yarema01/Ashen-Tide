# Ashen Tide

A single-player 2.5D action RPG for Windows that also runs in the browser. A swordsman washes ashore on cursed islands where the great
lighthouse has gone dark. Go and light it.

Almost everything you see and hear is made by code: no textures, sounds or music were downloaded.

The one exception is the hero's body and movements, from these free packs by [Kay Lousberg](https://kaylousberg.com), under
[CC0](https://creativecommons.org/publicdomain/zero/1.0/) (free for any use, no credit required):

- [KayKit Character Pack: Adventurers 2.0](https://kaylousberg.itch.io/kaykit-adventurers)
- [KayKit Character Animations 1.1](https://kaylousberg.itch.io/kaykit-character-animations)

To go back to the hero made from shapes, set `KAYKIT_HERO` to `false` in `src/render/models/kaykit.ts`. To copy the files out
of the packs again, unpack them into `downloads/` and run `python tools/kaykit.py`.

## Play

**Just want to play?** Download `Ashen-Tide-windows.zip` from the [latest release](https://github.com/Yarema01/Ashen-Tide/releases/latest),
extract it and run `Ashen Tide.exe`.

**As a Windows game:** open `release/Ashen Tide-win32-x64/Ashen Tide.exe`. It needs no browser, no internet and nothing
installed. Keep the whole folder together; to move the game, move the folder. If `release` is missing, make it with
`npm install` and then `npm run desktop:build`.

It starts full screen. **F11** or **Alt+Enter** switches to a window, and it remembers which you used last. Progress is saved in
`%APPDATA%\Ashen Tide`, separate from any browser save.

**In a browser:** open `dist/index.html` with a double-click. It is one file, needs no server and no internet connection.
If `dist` is missing, build it first (see below).

In a browser, progress is saved in that browser, on that computer. The saved game stays with the browser and the address you opened,
so the double-clicked file and the development address each keep their own.

**From the source** (needs [Node.js](https://nodejs.org) 22.12 or newer):

```powershell
npm install
npm run dev
```

Then open the address it prints. To make the single file again: `npm run build`.

For the browser version you need one with WebGL 2 and hardware acceleration switched on.

## Controls

| | Keyboard and mouse | Gamepad |
|---|---|---|
| Walk | W A S D or arrows | Left stick |
| Aim | Mouse | Right stick |
| Light attack | Left button | X |
| Heavy attack (hold with the greatsword) | Right button | Y |
| Block, parry | Shift | LB |
| Lock on to an enemy | C or middle button | Press right stick |
| Dodge | Space | A |
| Skills 1, 2, 3 | Q E R | RB, RT, LT |
| Interact | F | B |
| Flask, tonic | 1, 2 | D-pad up, down |
| Switch weapon | X or wheel | D-pad right |
| Pack, skills, map | I, K, M | View, –, D-pad left |
| Pause | Esc | Menu |

The game is in English and Ukrainian: **Settings → Language**. On a computer set to Ukrainian it starts in Ukrainian.

Keys can be changed under Settings. A browser starts sound only after a click or key press, so press a key once if you
play with a gamepad and hear nothing.

## How to fight

- A mark on the ground shows where a blow will land and fills up until it does.
- **Orange** can be blocked or parried. **Red** cannot: dodge or walk out.
- Raise your guard just before a hit to **parry**, then strike for a counter.
- Dodge at the last moment to slow time.
- Shields shrug off light cuts. Wear them down with heavy blows, parry, or get behind.
- Rest at Tidelamps to heal and refill the flask. Enemies come back when you do.
- If you fall you drop your gold. Walk back to it to pick it up; fall again first and it is gone.

| Weapon | Feel |
|---|---|
| Longsword | Balanced. Parry and counter |
| Twin blades | Fast. The heavy flurry opens bleeding wounds |
| Greatsword | Slow. A fully charged slam shatters shields |
| Harpoon | Long reach. Keeps enemies at a distance |
| Spear | Quick jabs from far off. Hold the heavy attack to charge in |

Each weapon type has its own skill tree (the fifth column on the Skills tab; the small buttons switch between weapons). Those
skills work only while you hold that type of weapon. The pike is sold by the smith in Saltmere.

The story takes you from Driftwood Shore and the Wrecked Galleon, through the village of Saltmere, to Whisper Forest and
Root Hollow, and finally the Dark Lighthouse and the Endless Stair. There are two endings.

After Captain Merrow, a ferry leaves the jetty of Saltmere for the island of Gullrock. From there you can sail on to the White Reach
and its Icehold, and to Vael, the Sunken City. These places are extra: the story can be finished without them. There are three save slots.

The people of Saltmere have eight side quests, and the people of Gullrock, across the ferry, have six more. A **!** over someone means they have work for you, a **?** means they are
waiting for what you found. The journal keeps track, and purple dots on the map show where to look.

## Fishing

Stand by the little jetty south of the harbour in Saltmere and press **F**. When the fish bites, press **F** again quickly.
Each catch pays gold. The numbers and fish are in `src/data/fishing.ts`.

## Armour dyes

Open the pack, pick an armour and choose a dye below it. A dye is paid for once. Colours and prices are in `src/data/dyes.ts`.

## Secret bosses

Two optional, hard fights are hidden off the main path, one on Driftwood Shore and one in Whisper Forest. Each gives its own weapon.
Their health and damage are at the top of `src/data/enemies/secret.ts`.

## Bestiary and achievements

Both are tabs in the pack. The bestiary writes down every enemy you put to rest; after five of a kind (one for a boss) it also tells
its health, weak spots and resistances. The 24 achievements stay with you when you sail again. The texts and goals are in
`src/data/bestiary.ts` and `src/data/deeds.ts`.

## After the story

- **Brannagh's pit** on Gullrock opens once you have settled Brannagh's wager. Face every boss you have beaten against the clock,
  or hold the sand against endless waves. Falling there costs nothing.
- **Sail again** (New Game+) appears on the ending page and in the pause menu. The story starts over with your level, skills and
  gear, enemies are much stronger, and the main bosses have a new move. The numbers are in `src/data/trials.ts`.

## Debug menu

Press **F1** (or the key left of 1) to jump to any region or boss with suitable gear, become unable to die, get items and
skills, skip boss phases, watch an ending, or let the game play itself. Jumping uses your current save, so begin a new
voyage first if you care about it.

## For developers

```powershell
npm run check
npm run test:e2e
```

`check` runs the type check and the rule tests, including a bot that plays the story, the islands and New Game+ without a browser. `test:e2e`
drives the installed Google Chrome. After a build, `node tools/file-check.mjs` opens `dist/index.html` from disk and
checks that a save survives a restart.

`npm run desktop` opens the desktop window without packing it. After `npm run desktop:build`, `node tools/desktop-check.mjs`
runs the packed game and checks full screen, sound, quitting and saving.

| Folder | What is in it |
|---|---|
| `src/data` | Enemies, items, skills, levels, quests, story and the Ukrainian texts, as plain data |
| `src/sim` | Game rules. No drawing and no browser code |
| `src/render` | Drawing, animation, effects |
| `src/audio`, `src/ui`, `src/input` | Sound, menus, controls |
| `desktop` | The Windows window around the game (Electron) |
| `tests`, `tools` | Tests, balance runs and screenshot tools |

**Texts and languages:** the English text in the code is also the key. Ukrainian is in `src/data/uk.ts` and `src/data/ukMore.ts`, and `src/i18n.ts` looks it
up. Tests fail when a text has no translation.

**Swapping in better models:** all characters go through the `ModelProvider` interface in
`src/render/models/provider.ts`. Write another class that implements it, and hand that to `GameView` instead of
`ProceduralModels`.

See `PLAN.md` for the architecture and `DECISIONS.md` for the choices made along the way.
