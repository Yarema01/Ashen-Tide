import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';

/**
 * Inlines the bundle into index.html as a classic script. Browsers refuse to
 * load ES modules over file://, so without this the build would need a server.
 */
function singleFile(): Plugin {
  return {
    name: 'ashen-tide-single-file',
    enforce: 'post',
    apply: 'build',
    generateBundle(_options, bundle) {
      const html = bundle['index.html'];
      if (!html || html.type !== 'asset') return;
      let page = String(html.source);
      for (const [file, item] of Object.entries(bundle)) {
        if (item.type === 'chunk') {
          const tag = new RegExp(`<script[^>]*src="[^"]*${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*></script>`);
          const code = item.code.replace(/<\/script/gi, '<\\/script');
          page = page.replace(tag, '');
          page = page.replace('</body>', () => `<script>${code}</script>\n</body>`);
          delete bundle[file];
        } else if (file.endsWith('.css')) {
          const tag = new RegExp(`<link[^>]*href="[^"]*${file.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"[^>]*>`);
          page = page.replace(tag, () => `<style>${String(item.source)}</style>`);
          delete bundle[file];
        }
      }
      html.source = page;
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [singleFile()],
  assetsInclude: ['**/*.glb'],
  build: {
    target: 'es2022',
    modulePreload: false,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 4000,
    rollupOptions: { output: { format: 'iife' } },
  },
  server: { port: 5173, strictPort: true },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
  },
});
