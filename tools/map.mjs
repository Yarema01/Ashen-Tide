// Saves the full map of every level given. Used as a playtest script: node tools/play.mjs tools/map.mjs out
export default async ({ page, shot, go }) => {
  for (const id of (process.env.LEVELS ?? 'shore').split(',')) {
    await go(id);
    await page.evaluate(() => {
      const g = window.ashen;
      g.hold = true;
      g.map.explored.reveal(0, 0, 999);
      const c = document.createElement('canvas');
      c.width = 1600; c.height = 900; c.id = 'mapdump';
      c.style.cssText = 'position:fixed;inset:0;z-index:99;background:#16242b';
      const p = g.world.player;
      g.map.full(c, p.x, p.z, p.facing);
      document.body.append(c);
    });
    await shot(`map_${id}`);
    await page.evaluate(() => { document.getElementById('mapdump').remove(); window.ashen.hold = false; });
  }
};
