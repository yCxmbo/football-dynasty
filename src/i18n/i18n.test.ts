import { describe, expect, it } from 'vitest';
import { es } from './es';
import { pt } from './pt';

/** Literal interface strings that are deliberately left as they are (fonts, key names, fragments). */
const LEAVE = new Set(['Barlow, Arial, sans-serif', 'Spacebar', 'Tab', 'The', 'The Boss']);

function literals() {
  const files = { ...import.meta.glob('../screens/*.tsx', { query: '?raw', import: 'default', eager: true }), ...import.meta.glob('../App.tsx', { query: '?raw', import: 'default', eager: true }) } as Record<string, string>;
  const out = new Set<string>();
  for (const s of Object.values(files)) {
    for (const m of s.matchAll(/\btr\(("(?:[^"\\]|\\.)*")/g)) out.add((JSON.parse(m[1]) as string).trim());
    for (const m of s.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)) out.add(m[1].replace(/\\'/g, "'").trim());
  }
  return [...out].filter((k) => k && /[A-Za-z]{2}/.test(k) && !LEAVE.has(k));
}

describe('translations', () => {
  it('Spanish and Portuguese cover the same keys, with no empty text', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(pt).sort());
    for (const d of [es, pt]) for (const [k, v] of Object.entries(d)) { expect(v.trim(), k).not.toBe(''); }
  });
  it('placeholders in a translation all exist in the English', () => {
    for (const d of [es, pt]) for (const [k, v] of Object.entries(d)) {
      const have = new Set(k.match(/\{\w+\}/g) ?? []);
      for (const p of v.match(/\{\w+\}/g) ?? []) expect(have.has(p), `${k} → ${v}`).toBe(true);
    }
  });
  it('every text the screens ask to translate has a Spanish and a Portuguese version', () => {
    const missing = literals().filter((k) => !(k in es) || !(k in pt));
    expect(missing).toEqual([]);
  });
});
