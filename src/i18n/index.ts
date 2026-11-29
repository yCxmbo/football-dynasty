/* The interface in English, Spanish or Portuguese. Screens wrap their text in tr('English text'): the English is
   the key, so anything without a translation simply shows in English. Names, competitions and generated messages
   (inbox, news, press, commentary) stay in English. The language is kept per browser, not in a save. */
import { createContext, useContext } from 'react';
import { setLocale } from '../engine/locale';

export type Lang = 'en' | 'es' | 'pt';
export const LANGS: Array<{ id: Lang; name: string; locale: string }> = [
  { id: 'en', name: 'English', locale: 'en-GB' },
  { id: 'es', name: 'Español', locale: 'es-ES' },
  { id: 'pt', name: 'Português (Brasil)', locale: 'pt-BR' },
];
// each language's dictionary is its own download, fetched when chosen (English needs none)
const DICTS: Partial<Record<Lang, Record<string, string>>> = { en: {} };
const LOADERS: Record<Exclude<Lang, 'en'>, () => Promise<Record<string, string>>> = {
  es: () => import('./es').then((m) => m.es),
  pt: () => import('./pt').then((m) => m.pt),
};
/** Fetches a language's dictionary (once). */
export async function loadLang(l: Lang) {
  if (DICTS[l]) return;
  try { DICTS[l] = await LOADERS[l as Exclude<Lang, 'en'>](); } catch { DICTS[l] = {}; /* offline before it was cached: English */ }
}
const KEY = 'fd-lang';

function initial(): Lang {
  try { const v = localStorage.getItem(KEY); if (v === 'en' || v === 'es' || v === 'pt') return v; } catch { /* storage blocked */ }
  const nav = typeof navigator !== 'undefined' ? (navigator.language || '').slice(0, 2).toLowerCase() : '';
  return nav === 'es' ? 'es' : nav === 'pt' ? 'pt' : 'en';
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

/** Translates a piece of interface text. Spaces around it are kept; {name} placeholders are filled from vars. */
export function tr(text: string | undefined, vars?: Record<string, string | number | undefined>): string {
  if (!text) return text ?? '';
  const core = text.trim();
  let out = core ? (DICTS[lang]?.[core] ?? core) : text;
  if (core && core !== text) out = text.slice(0, text.indexOf(core)) + out + text.slice(text.indexOf(core) + core.length);
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k] ?? "") : m));
  return out;
}

/** The saved language's dictionary, loaded before the first render (main.tsx waits for it). */
export const langReady = typeof window === 'undefined' ? Promise.resolve() : loadLang(lang);

/** The language and a way to change it, provided by App (changing it re-renders every screen). */
export const LangContext = createContext<{ lang: Lang; change: (l: Lang) => void }>({ lang: 'en', change: () => {} });
export const useLang = () => useContext(LangContext);
