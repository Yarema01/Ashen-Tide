// The desktop window around the game. The game itself is the same single index.html that the browser build makes.
import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
// Packed, the page sits next to this file. From the source it is in dist.
const page = [join(here, 'index.html'), join(here, '../dist/index.html')].find((f) => existsSync(f));

// Tests keep their saves apart from the player's.
if (process.env.ASHEN_TIDE_DATA) app.setPath('userData', process.env.ASHEN_TIDE_DATA);
else app.setPath('userData', join(app.getPath('appData'), 'Ashen Tide'));

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('force_high_performance_gpu');
// No menu bar also means no Ctrl+R or Ctrl+W to lose a fight to.
Menu.setApplicationMenu(null);

const stateFile = () => join(app.getPath('userData'), 'window.json');
function wasFullscreen() {
  try {
    return JSON.parse(readFileSync(stateFile(), 'utf8')).fullscreen !== false;
  } catch {
    return true;
  }
}

let win = null;

function open() {
  win = new BrowserWindow({
    width: 1600,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    title: 'Ashen Tide',
    icon: join(here, 'icon.ico'),
    backgroundColor: '#0d1b22',
    fullscreen: wasFullscreen(),
    webPreferences: { preload: join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false },
  });
  const toggle = () => win.setFullScreen(!win.isFullScreen());
  win.webContents.on('before-input-event', (e, k) => {
    if (k.type !== 'keyDown' || k.isAutoRepeat) return;
    if (k.key === 'F11' || (k.alt && k.key === 'Enter')) {
      e.preventDefault();
      toggle();
    }
  });
  // The game never leaves its page. A link, if there ever is one, opens in the real browser.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://')) void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.on('close', () => {
    try {
      writeFileSync(stateFile(), JSON.stringify({ fullscreen: win.isFullScreen() }));
    } catch {
      /* the window then opens full screen next time */
    }
  });
  win.on('closed', () => { win = null; });
  void win.loadFile(page);
}

if (!page) {
  console.error('dist/index.html is missing. Run: npm run build');
  app.exit(1);
} else if (!app.requestSingleInstanceLock()) {
  // Two copies would overwrite each other's save.
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win?.isMinimized()) win.restore();
    win?.focus();
  });
  ipcMain.on('fullscreen', () => win?.setFullScreen(!win.isFullScreen()));
  ipcMain.on('quit', () => win?.close());
  app.on('window-all-closed', () => app.quit());
  void app.whenReady().then(open);
}
