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

/** Ask the browser for the first screen's code alongside the main script: the game for a returning player (a saved
    career), the new-game screen and the real-world database for a first visit (see src/main.tsx). */
function preloadStart() {
  const first = ['/src/FirstRun.tsx', '/src/screens/NewGame.tsx', '/src/data/real/index.ts'], back = ['/src/App.tsx'];
  return {
    name: 'fd-preload-start',
    apply: 'build' as const,
    transformIndexHtml: {
      order: 'post' as const,
      handler(_html: string, ctx: { bundle?: Record<string, { type: string; facadeModuleId?: string | null; moduleIds?: string[]; fileName: string; imports?: string[] }> }) {
        const base = process.env.BASE_PATH || '/';
        const bundle = ctx.bundle ?? {};
        // the chunks asked for, and everything they import statically (so nothing waits for a second round trip)
        const files = (want: string[]) => {
          const out = new Set<string>();
          const add = (f: string) => { if (out.has(f) || !bundle[f]) return; out.add(f); for (const i of bundle[f].imports ?? []) add(i); };
          for (const c of Object.values(bundle)) if (c.type === 'chunk' && want.some((w) => (c.facadeModuleId ?? '').endsWith(w) || (c.moduleIds ?? []).some((m) => m.endsWith(w)))) add(c.fileName);
          return [...out].map((f) => base + f);
        };
        const js = `(function(){var r;try{r=JSON.parse(localStorage.getItem('football-dynasty:careers')||'[]').length>0||!!localStorage.getItem('football-dynasty:save:v1')}catch(e){r=true}(r?${JSON.stringify(files(back))}:${JSON.stringify(files(first))}).forEach(function(h){var l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href=h;document.head.appendChild(l)})})();`;
        return [{ tag: 'script', children: js, injectTo: 'head' as const }];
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
