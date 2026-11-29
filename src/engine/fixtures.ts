/** Fixtures are created by competitions.ts; this module only formats dates. */
import { getLocale } from './locale';
export function formatDate(iso: string) {
  const d = new Date(iso + 'T12:00:00Z');
  return d.toLocaleDateString(getLocale(), { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
}
