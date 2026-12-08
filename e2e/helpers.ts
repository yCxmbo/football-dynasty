import { expect, type Page, type TestInfo } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');

/** Collects page errors; call `assertClean()` at the end of a test. */
export function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  return {
    errors,
    async assertClean() {
      expect(errors, 'page errors').toEqual([]);
      const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(over, 'horizontal overflow (px)').toBeLessThanOrEqual(1);
    },
  };
}

export const isPhone = (info: TestInfo) => info.project.name === 'phone';

/** A fresh browser profile in a language (English by default), before the page loads. */
export async function setLanguage(page: Page, lang = 'en', extra: Record<string, string> = {}) {
  await page.addInitScript(([l, x]) => {
    if (sessionStorage.getItem('e2e-init')) return;
    localStorage.setItem('fd-lang', l as string);
    for (const [k, v] of Object.entries(x as Record<string, string>)) localStorage.setItem(k, v);
    sessionStorage.setItem('e2e-init', '1');
  }, [lang, extra] as const);
}

/** Starts a career with the default club and waits for Home. */
export async function startCareer(page: Page, button = 'Start career') {
  await page.goto('/');
  await page.getByRole('button', { name: button }).click();
  await expect(page.locator('.fd-main')).toBeVisible({ timeout: 60_000 });
  await page.waitForTimeout(500);
}

/** Move through preseason until a real first-team match can be started. */
export async function reachFirstMatch(page: Page) {
  const talk = page.locator('[role=dialog][aria-label="Team talk"]');
  for (let i = 0; i < 100 && !(await talk.count()); i++) {
    await primary(page).click();
    await page.waitForTimeout(120);
  }
  await expect(talk).toBeVisible({ timeout: 15_000 });
  return talk;
}

/** Opens a screen with the keyboard shortcut (works at every width). */
export async function goTo(page: Page, key: string) {
  await page.locator('body').press('g');
  await page.locator('body').press(key);
  await page.waitForTimeout(400);
}

/** The main action in the top bar (Continue / Play match / End turn). */
export const primary = (page: Page) => page.locator('.sim-actions > .fd-btn').last();

/** Runs axe on a part of the page; WCAG 2 A/AA violations fail the test. */
export async function axe(page: Page, selector = '.fd-main') {
  await page.addScriptTag({ content: AXE });
  const v = await page.evaluate(async (sel) => {
    const w = window as unknown as { axe: { run: (n: Element, o: object) => Promise<{ violations: Array<{ id: string; nodes: Array<{ target: string[] }> }> }> } };
    const el = document.querySelector(sel);
    if (!el) return ['no element ' + sel];
    return (await w.axe.run(el, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] } })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(', ')}`);
  }, selector);
  expect(v, `accessibility (${selector})`).toEqual([]);
}

/** Home is showing (its headline changes with results, so check the navigation instead). */
export async function expectHome(page: Page, timeout = 60_000) {
  await expect(page.locator('[aria-current="page"]:visible', { hasText: 'Home' }).first()).toBeVisible({ timeout });
}
