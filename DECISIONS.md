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
