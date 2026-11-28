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

// GitHub Pages serves the game from /<repo>/; the deploy workflow sets BASE_PATH.
export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [react(), offline()],
  test: { environment: 'node', include: ['src/**/*.test.ts'] },
} as never);
