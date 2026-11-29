import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** After a build: list every file for the service worker to cache, and stamp the worker with a build id. */
function offline() {
  return {
    name: 'fd-offline',
    apply: 'build' as const,
    closeBundle() {
      const out = 'dist';
      const files: string[] = [];
      const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else files.push(relative(out, p).split('\\').join('/')); } };
      walk(out);
      writeFileSync(join(out, 'sw-manifest.json'), JSON.stringify(files.filter((f) => f !== 'sw.js' && f !== 'sw-manifest.json' && !f.endsWith('.map'))));
      const sw = join(out, 'sw.js');
      writeFileSync(sw, readFileSync(sw, 'utf8').replace('__BUILD__', Date.now().toString(36)));
    },
  };
}

/** Ask the browser for the new-game screen and the real-world database alongside the main script, so a first visit
    doesn't wait for one before requesting the other. */
function preloadStart() {
  const wanted = ['/src/screens/NewGame.tsx', '/src/data/real/index.ts'];
  return {
    name: 'fd-preload-start',
    apply: 'build' as const,
    transformIndexHtml: {
      order: 'post' as const,
      handler(_html: string, ctx: { bundle?: Record<string, { type: string; facadeModuleId?: string | null; fileName: string }> }) {
        const base = process.env.BASE_PATH || '/';
        return Object.values(ctx.bundle ?? {}).filter((c) => c.type === 'chunk' && c.facadeModuleId && wanted.some((w) => c.facadeModuleId!.endsWith(w)))
          .map((c) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: base + c.fileName }, injectTo: 'head' as const }));
      },
    },
  };
}

// GitHub Pages serves the game from /<repo>/; the deploy workflow sets BASE_PATH.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), offline(), preloadStart()],
  // react and the design-system bundle change rarely: their own chunks stay cached across game updates
  build: { rollupOptions: { output: { manualChunks: (id: string) => (/node_modules\/(react|react-dom|scheduler)\//.test(id) ? 'vendor' : id.includes('/src/ds/') ? 'ds' : undefined) } } },
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as never);
