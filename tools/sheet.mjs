// Joins screenshots into one contact sheet. Usage: node tools/sheet.mjs out.png cols cropW cropH a.png b.png ...
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
const [out, cols, cw, ch, ...files] = process.argv.slice(2);
const browser = await chromium.launch({ channel: 'chrome' });
const w = Number(cw), h = Number(ch), n = Number(cols);
const page = await browser.newPage({ viewport: { width: w * n, height: h * Math.ceil(files.length / n) } });
const cells = files.map((f) => `<div style="width:${w}px;height:${h}px;background:url(data:image/png;base64,${readFileSync(f).toString('base64')}) center/${process.env.FIT ? 'contain no-repeat' : 'auto'};position:relative"><b style="position:absolute;left:4px;top:2px;font:14px sans-serif;color:#fff;background:#000a;padding:1px 5px">${f.split(/[\\/]/).pop()}</b></div>`).join('');
await page.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${n},${w}px)">${cells}</body>`);
await page.screenshot({ path: out });
await browser.close();
