# Decisions

Choices made without asking, with the reason for each.

| # | Decision | Why |
|---|---|---|
| 1 | Fixed 120 Hz simulation with render interpolation | Same rules at any frame rate, smooth at 180 Hz, testable without a browser |
| 2 | Levels are shapes turned into a signed distance field (0.5 m grid) | Organic coastlines, smooth wall sliding, cheap line of sight, and it feeds terrain, foam and the map |
| 3 | One skinned mesh per character, each part rigidly bound to a bone | One draw call per character, and GLTF characters can replace them later |
| 4 | See-through occluders use a dithered cut-out around the camera-to-player line | No transparency sorting, works for any wall or tree, costs almost nothing |
| 5 | The production build is one `index.html` that opens by double-click | "No server" taken literally; browsers block module scripts on `file://` |
| 6 | Playwright drives the installed Chrome | No browser download, and it uses the real GPU |
| 7 | Isometric camera: 45° yaw, 50° pitch, narrow 30° lens | Reads as 2.5D and shows two sides of every object |
| 8 | A bot plays every level headlessly through the normal input record | Proves each region can be finished after every change, and gives numbers for balance |
| 9 | Two weapons carried, swapped with one key; runes move freely, forging does not | Trying things out is free, commitment is in ore and gold |
| 10 | Boss weapons start one level below the best weapon owned | A new weapon is usable at once and earlier forging is not wasted |
| 11 | Forgetting all skills costs gold per level, at the trainer | Mistakes can be undone, but it is still a decision |
| 12 | Lamps double as fast travel, checkpoints and flask refills | One object to learn; walking back through cleared areas is optional |
| 13 | The choice at the great lamp can be put off, and made again after an ending | Nobody loses an ending by closing the game or by curiosity |
| 14 | The Keeper's last phase darkens the room instead of only speeding him up | The fight changes shape: the warnings and the turning beams become the light you read by |
| 15 | After an ending the hero wakes in Saltmere and the isles stay open | Finishing the story should not end the save |
| 16 | Shapes are kept between levels only if marked as shared; everything else is freed on leaving | Long sessions do not slowly fill graphics memory. A browser test guards it |
| 17 | The Windows version is the same page in an Electron window | Same game and same Chromium drawing on every PC, at the price of a large folder |
| 18 | The English text is the key for its translation | Data stays readable, nothing has to be renamed, and a test finds every text without a translation |
| 19 | Surface textures are painted once on the graphics card at the start | Nothing to download, the build stays one small file, and all surfaces share one texture array |
| 20 | Side quests use their own enemies and keys, placed only while the quest is on | The main story and its balance stay as they were for players who skip them |
| 21 | Enemies in the pit leave no gold, experience or materials; the pit pays a set sum itself | Boss materials cannot be farmed there, and the forge keeps its price |
| 22 | New Game+ strengthens the first region most | The hero keeps everything, so one multiplier for all places would make the shore trivial or the tower impossible |
| 23 | New Game+ was set by the average test bot: about 3 deaths a run with story gear, 0 to 2 with everything | The first numbers gave no deaths at all, the second try 10 deaths on one boss |
