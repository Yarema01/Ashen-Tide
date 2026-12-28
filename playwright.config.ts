import { defineConfig } from '@playwright/test';

/** Uses the installed Chrome, so no browser has to be downloaded. */
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 120_000,
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: {
    channel: 'chrome',
    baseURL: 'http://localhost:4173',
    viewport: { width: 1600, height: 900 },
    launchOptions: { args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--mute-audio'] },
  },
  webServer: { command: 'npm run build && npm run preview', port: 4173, reuseExistingServer: false, timeout: 180_000 },
});
