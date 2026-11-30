import { defineConfig } from '@playwright/test';

/* Browser checks of the built game (npm run e2e): each spec runs at desktop and phone widths against `vite preview`.
   Build first (npm run build). In CI they run before every deploy. */
const ci = !!process.env.CI;
export default defineConfig({
  testDir: 'e2e',
  timeout: 180_000,
  expect: { timeout: 15_000 },
  workers: 1,
  retries: ci ? 1 : 0,
  reporter: ci ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173/',
    serviceWorkers: 'block',
    trace: ci ? 'retain-on-failure' : 'off', // recording every test costs a third of the run
    screenshot: 'only-on-failure',
    ...(process.env.PW_CHROMIUM ? { launchOptions: { executablePath: process.env.PW_CHROMIUM } } : {}),
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1360, height: 900 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173/', reuseExistingServer: !ci, timeout: 60_000 },
});
