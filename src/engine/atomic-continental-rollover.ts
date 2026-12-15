import { settleContinentalPrizes } from './continental-prizes';
import type { GameState } from './types';
import { makeCalendar, setupScopedContinental } from './competitions';
import { continentalSeasonRecord, markContinentalCompletion, recordContinentalQualification } from './continental-lifecycle';
import { archiveContinentalCompetition } from './continental-archive';
import { planContinentalQualificationAt } from './continental-qualification-cutoff';
import { planDomesticCalendarReplacement } from './domestic-calendar-replacement';
import { reindexTvRounds } from './calendar-tv-reindex';
import { createRng } from './rng';
import { dateOf } from './windows';

/** Experimental all-or-nothing rollover for a set of completed continental
 * competitions. Roll related tiers together if their entrants exchange places.
 * The caller supplies the qualification cutoff, which cannot be in the future.
 * Existing competition formats must fit the next field and calendar. */
export function prepareAtomicContinentalRollover(s: GameState, scope: ReadonlySet<string>, cutoff: string, options: { settlePrizes?: boolean } = {}): GameState | undefined {
  if (!scope.size || cutoff > dateOf(s)) return undefined;
  for (const id of scope) if (s.comps[id]?.kind !== 'continental') return undefined;
  const qualification = planContinentalQualificationAt(s, cutoff);
  if (!qualification) return undefined;
  const ids = [...scope].sort((a, b) => (s.comps[a].rank ?? 0) - (s.comps[b].rank ?? 0) || a.localeCompare(b));
  const draft = structuredClone(s);
  const years = new Map<string, number>();
  for (const id of ids) {
    const record = continentalSeasonRecord(draft, id);
    if (!markContinentalCompletion(draft, id) && record.finalizedYear !== record.year) return undefined;
    if (!archiveContinentalCompetition(draft, id)) return undefined;
    if (options.settlePrizes && !settleContinentalPrizes(draft, id)) return undefined;
    if (!qualification.entrants[id]?.length || record.year >= 9999) return undefined;
    years.set(id, record.year + 1);
  }
  // Assign all new fields before allocating fillers, so one tier cannot
  // consume another tier's newly qualified clubs.
  for (const id of ids) draft.qualified[id] = [...qualification.entrants[id]];
  const used = new Set<string>();
  for (const c of Object.values(draft.comps)) if (c.kind === 'continental') {
    for (const club of draft.qualified[c.id] ?? []) {
      if (used.has(club)) return undefined;
      used.add(club);
    }
  }
  const originalWeeks = draft.leagueWeeks;
  const replacement = [...new Set(years.values())].flatMap(year =>
    makeCalendar(draft, year, { experimentalDomestic: true }).flatMap(slot =>
      slot.entries.filter(e => years.get(e.comp) === year).map(e => ({ ...e, date: slot.date }))));
  draft.leagueWeeks = originalWeeks;
  const calendar = planDomesticCalendarReplacement(draft, scope, replacement);
  if (!calendar) return undefined;
  const tvRounds = reindexTvRounds(draft, calendar.calendar, scope);
  Object.assign(draft, calendar);
  if (tvRounds) draft.tvRounds = tvRounds;
  const rng = createRng(draft.rngState);
  for (const id of ids) {
    delete draft.cups[id];
    delete draft.groups[id];
    delete draft.independentContinentalSeasons![id];
    if (!recordContinentalQualification(draft, id, years.get(id)!, qualification)) return undefined;
    if (!setupScopedContinental(draft, rng, id)) return undefined;
  }
  draft.rngState = rng.state();
  return draft;
}
