// Packs dist/index.html and the desktop window into a folder with Ashen Tide.exe.
// Usage: npm run desktop:build   (which makes dist first)
import { packager } from '@electron/packager';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const electron = JSON.parse(readFileSync('node_modules/electron/package.json', 'utf8')).version;
// Only these files are packed, so nothing from the source folder can slip in.
const stage = mkdtempSync(join(tmpdir(), 'ashen-desktop-'));
try {
  cpSync('desktop', stage, { recursive: true });
  cpSync('dist/index.html', join(stage, 'index.html'));
  writeFileSync(join(stage, 'package.json'), JSON.stringify({ name: pkg.name, productName: 'Ashen Tide', version: pkg.version, main: 'main.mjs' }));
  const [out] = await packager({
    dir: stage,
    out: 'release',
    name: 'Ashen Tide',
    platform: 'win32',
    arch: 'x64',
    electronVersion: electron,
    icon: 'desktop/icon.ico',
    asar: true,
    prune: false,
    overwrite: true,
    win32metadata: { CompanyName: 'Ashen Tide', FileDescription: 'Ashen Tide', ProductName: 'Ashen Tide' },
  });
  console.log(`Ready: ${join(out, 'Ashen Tide.exe')}`);
} finally {
  rmSync(stage, { recursive: true, force: true });
}
