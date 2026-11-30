/* The interface in English, Spanish, Portuguese, French or German. Screens wrap their text in tr('English text'): the English is
   the key, so anything without a translation simply shows in English. Generated messages (inbox, press, talks,
   commentary) are stored in English and translated when shown, by trMsg: each message template in the engine is a
   dictionary key with {0}, {1}... for its blanks. Names stay as they are. The language is kept per browser, not in
   a save. */
import { createContext, useContext } from 'react';
import { setLocale } from '../engine/locale';

export type Lang = 'en' | 'es' | 'pt' | 'fr' | 'de';
export const LANGS: Array<{ id: Lang; name: string; locale: string }> = [
  { id: 'en', name: 'English', locale: 'en-GB' },
  { id: 'es', name: 'Español', locale: 'es-ES' },
  { id: 'pt', name: 'Português (Brasil)', locale: 'pt-BR' },
  { id: 'fr', name: 'Français', locale: 'fr-FR' },
  { id: 'de', name: 'Deutsch', locale: 'de-DE' },
];
// each language's dictionary is its own download, fetched when chosen (English needs none)
const DICTS: Partial<Record<Lang, Record<string, string>>> = { en: {} };
const LOADERS: Record<Exclude<Lang, 'en'>, () => Promise<Record<string, string>>> = {
  es: () => import('./es').then((m) => m.es),
  pt: () => import('./pt').then((m) => m.pt),
  fr: () => import('./fr').then((m) => m.fr),
  de: () => import('./de').then((m) => m.de),
};
/** Fetches a language's dictionary (once). */
export async function loadLang(l: Lang) {
  if (DICTS[l]) return;
  try { DICTS[l] = await LOADERS[l as Exclude<Lang, 'en'>](); } catch { DICTS[l] = {}; /* offline before it was cached: English */ }
}
const KEY = 'fd-lang';

function initial(): Lang {
  try { const v = localStorage.getItem(KEY); if (LANGS.some((l) => l.id === v)) return v as Lang; } catch { /* storage blocked */ }
  const nav = typeof navigator !== 'undefined' ? (navigator.language || '').slice(0, 2).toLowerCase() : '';
  return LANGS.some((l) => l.id === nav) ? (nav as Lang) : 'en';
}
let lang: Lang = typeof window === 'undefined' ? 'en' : initial();
setLocale(LANGS.find((l) => l.id === lang)!.locale);

export const getLang = () => lang;
export function setLang(l: Lang) {
  lang = l;
  setLocale(LANGS.find((x) => x.id === l)!.locale);
  try { localStorage.setItem(KEY, l); } catch { /* storage blocked */ }
  if (typeof document !== 'undefined') document.documentElement.lang = l;
}
if (typeof document !== 'undefined') document.documentElement.lang = lang;

/** German dates end with a full stop ("9. Aug."): don't double it when one ends a sentence. */
const tidy = (s: string) => (lang === 'de' && s.includes('..') ? s.replace(/(?<!\.)\.\.(?!\.)/g, '.') : s);

/** Translates a piece of interface text. Spaces around it are kept; {name} placeholders are filled from vars. */
export function tr(text: string | undefined, vars?: Record<string, string | number | undefined>): string {
  if (!text) return text ?? '';
  const core = text.trim();
  let out = core ? (DICTS[lang]?.[core] ?? core) : text;
  if (core && core !== text) out = text.slice(0, text.indexOf(core)) + out + text.slice(text.indexOf(core) + core.length);
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m));
  return tidy(out);
}

// trMsg: generated text matched against the dictionary's templates (keys with {0}-style blanks)
interface Template { re: RegExp; hint: string; out: string; weight: number }
const TEMPLATES: Partial<Record<Lang, Template[]>> = {};
const MSG_CACHE: Partial<Record<Lang, Map<string, string>>> = {};
const esc = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function templates(l: Lang): Template[] {
  let list = TEMPLATES[l];
  if (!list) {
    list = [];
    for (const [k, out] of Object.entries(DICTS[l] ?? {})) {
      if (!/\{\d+#?\}/.test(k)) continue;
      const parts = k.split(/\{\d+#?\}/);
      const literal = parts.join('');
      if ((literal.match(/[A-Za-z.,:;!?()]/g) ?? []).length < 4) continue; // too little to recognise it by
      const blanks = [...k.matchAll(/\{(\d+)(#?)\}/g)];
      const order = blanks.map((m) => Number(m[1]));
      // {3#} marks a blank that is a number or score (and any "(4–5 on penalties)" after it), so a name next to it
      // isn't split in the wrong place
      const re = new RegExp('^' + parts.map((x, i) => esc(x) + (i < blanks.length ? (blanks[i][2] ? '(\\d\\S*(?: \\([^)]*\\))?)' : i + 1 < blanks.length && parts[i + 1] === '' ? '(.+?)' : i > 0 && parts[i] === '' ? '((?: \\(.*?\\)|[,.;:!].*?)?)' : '(.*?)') : '')).join('') + '$', 's');
      const hint = parts.reduce((a, b) => (b.length > a.length ? b : a), '');
      // the blanks come back in the order they appear; remember which number each one was
      list.push({ re, hint, out: out.replace(/\{(\d+)#?\}/g, (_, n) => `\u0000${order.indexOf(Number(n))}\u0000`), weight: literal.length });
    }
    list.sort((a, b) => b.weight - a.weight);
    TEMPLATES[l] = list;
  }
  return list;
}
/** A filled-in blank, translated too where it is itself known text (keeping its spaces and brackets). */
const ORD: Partial<Record<Lang, (n: string) => string>> = { es: (n) => `${n}.º`, pt: (n) => `${n}º`, fr: (n) => (n === '1' ? '1er' : `${n}e`), de: (n) => `${n}.` };
const AND: Partial<Record<Lang, string>> = { es: 'y', pt: 'e', fr: 'et', de: 'und' };
/** A position (3rd) in the chosen language. */
export function ordinalFor(n: number): string {
  const f = ORD[lang];
  if (f) return f(String(n));
  const sfx = ['th', 'st', 'nd', 'rd'], v = n % 100;
  return n + (sfx[(v - 20) % 10] || sfx[v] || sfx[0]);
}
function blank(l: Lang, v: string, depth: number): string {
  if (depth >= 2) return v;
  const t0 = v.trim();
  // "3rd", "the Championship", "Tom and Sam": small grammar the templates can't hold
  const ord = /^(\d+)(st|nd|rd|th)$/.exec(t0);
  if (ord && ORD[l]) return v.replace(t0, ORD[l]!(ord[1]));
  if (/^the [A-Z]/.test(t0)) return v.replace(t0, blank(l, t0.slice(4), depth));
  const list = /^(.+?)((?:, .+?)*) and (.+)$/.exec(t0);
  if (list && AND[l] && !matchMsg(l, t0, depth + 1)) {
    const parts = [list[1], ...list[2].split(', ').filter(Boolean), list[3]];
    if (parts.length <= 8) return v.replace(t0, parts.slice(0, -1).map((x) => blank(l, x, depth)).join(', ') + ` ${AND[l]} ` + blank(l, parts[parts.length - 1], depth));
  }
  const whole = v.trim() ? matchMsg(l, v.trim(), depth + 1) : undefined;
  if (whole !== undefined) return v.replace(v.trim(), whole);
  const m = /^(\s*\()(.*)(\)\s*)$/s.exec(v);
  if (!m) return v;
  const t = matchMsg(l, m[2], depth + 1);
  return t === undefined ? v : m[1] + t + m[3];
}
function matchMsg(l: Lang, text: string, depth: number): string | undefined {
  const d = DICTS[l] ?? {};
  if (d[text] !== undefined) return d[text];
  // a word lower-cased mid-sentence ("out with a sprained ankle"): look it up capitalised
  const cap = text.charAt(0).toUpperCase() + text.slice(1);
  if (cap !== text && d[cap] !== undefined) return d[cap].charAt(0).toLowerCase() + d[cap].slice(1);
  for (const t of templates(l)) {
    if (t.hint && !text.includes(t.hint)) continue;
    const m = t.re.exec(text);
    if (!m) continue;
    return t.out.replace(/\u0000(\d+)\u0000/g, (_, i) => blank(l, m[Number(i) + 1] ?? '', depth));
  }
  return undefined;
}
/** Translates generated text (a message line, a press question, a commentary line). Whole matches first, then
    sentence by sentence; anything unknown stays in English. */
export function trMsg(text: string | undefined): string {
  if (!text || lang === 'en' || !DICTS[lang]) return text ?? '';
  const cache = (MSG_CACHE[lang] ??= new Map());
  const hit = cache.get(text);
  if (hit !== undefined) return hit;
  const core = text.trim();
  let out = core ? matchMsg(lang, core, 0) : undefined;
  if (out === undefined && core) {
    // several sentences joined: translate each
    const parts = core.split(/(?<=[.!?”])\s+(?=[“A-Z0-9])/);
    out = parts.length > 1 ? parts.map((p) => matchMsg(lang, p, 0) ?? p).join(' ') : core;
  }
  if (core !== text) out = text.slice(0, text.indexOf(core)) + out + text.slice(text.indexOf(core) + core.length);
  out = tidy(out!);
  if (cache.size > 5000) cache.clear();
  cache.set(text, out);
  return out;
}

const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** A message's stored date ("Wed 20 Aug" or "2025-08-20") in the chosen language. */
export function trDate(d: string | undefined): string {
  if (!d || lang === 'en') return d ?? '';
  const loc = LANGS.find((x) => x.id === lang)!.locale;
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d);
  if (iso) return new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
  const m = /^(\w{3}) (\d{1,2}) (\w{3})$/.exec(d);
  if (!m || !WD.includes(m[1]) || !MO.includes(m[3])) return d;
  // 7 Jan 2024 was a Sunday: borrow the names from it
  const wd = new Intl.DateTimeFormat(loc, { weekday: 'short' }).format(new Date(2024, 0, 7 + WD.indexOf(m[1])));
  const mo = new Intl.DateTimeFormat(loc, { month: 'short' }).format(new Date(2024, MO.indexOf(m[3]), 1));
  return `${wd} ${m[2]} ${mo}`.replace(/\./g, '');
}

/** The saved language's dictionary, loaded before the first render (main.tsx waits for it). */
export const langReady = typeof window === 'undefined' ? Promise.resolve() : loadLang(lang);

/** The language and a way to change it, provided by App (changing it re-renders every screen). */
export const LangContext = createContext<{ lang: Lang; change: (l: Lang) => void }>({ lang: 'en', change: () => {} });
export const useLang = () => useContext(LangContext);
