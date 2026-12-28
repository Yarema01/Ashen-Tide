// Draws desktop/icon.ico from the icon in index.html. Usage: node tools/icon.mjs
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';

const src = readFileSync('index.html', 'utf8').match(/rel="icon" href="([^"]+)"/)[1];
const sizes = [16, 32, 48, 256];
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage();
const pngs = [];
for (const s of sizes) {
  await page.setViewportSize({ width: s, height: s });
  await page.setContent(`<style>*{margin:0}img{display:block;width:${s}px;height:${s}px}</style><img src="${src}">`);
  pngs.push(await page.screenshot({ omitBackground: true }));
}
await browser.close();
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(1, 2);
head.writeUInt16LE(sizes.length, 4);
let at = head.length;
pngs.forEach((png, i) => {
  const o = 6 + 16 * i;
  head.writeUInt8(sizes[i] % 256, o);
  head.writeUInt8(sizes[i] % 256, o + 1);
  head.writeUInt16LE(1, o + 4);
  head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(png.length, o + 8);
  head.writeUInt32LE(at, o + 12);
  at += png.length;
});
writeFileSync('desktop/icon.ico', Buffer.concat([head, ...pngs]));
