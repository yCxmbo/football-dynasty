import type { GameState, DomesticSeasonRecord } from './types';
import { domesticSeasonReadiness } from './domestic-progress';

type LifecycleState = Pick<GameState, 'year' | 'domesticSeasons' | 'calendar' | 'fixtures' | 'comps' | 'cups'>;

/** Existing saves use the shared simulation year until independent calendars are activated. */
export function domesticSeasonRecord(s: LifecycleState, leagueId: string): DomesticSeasonRecord {
  if (s.comps[leagueId]?.kind !== 'league') throw new RangeError('Unknown domestic league');
  const existing = s.domesticSeasons?.[leagueId];
  return existing?.year === s.year ? { ...existing } : { year: s.year };
}

/** Record readiness once per shared season. No sporting side effects are applied. */
export function recordDomesticCompletion(s: LifecycleState, leagueId: string): boolean {
  const record = domesticSeasonRecord(s, leagueId);
  if (record.finalizedYear === record.year || !domesticSeasonReadiness(s, leagueId).ready) return false;
  (s.domesticSeasons ??= {})[leagueId] = { ...record, finalizedYear: record.year };
  return true;
}

/** Explicit opening-year ledger for experimental calendars. Kept separate
 * from shared-season metadata so old saves retain their existing semantics. */
export function independentDomesticYear(s: Pick<GameState, 'year' | 'comps' | 'independentDomesticSeasons'>, leagueId: string): DomesticSeasonRecord {
  if (s.comps[leagueId]?.kind !== 'league') throw new RangeError('Unknown domestic league');
  return { ...(s.independentDomesticSeasons?.[leagueId] ?? { year: s.year }) };
}

type IndependentState = Pick<GameState, 'year' | 'comps' | 'calendar' | 'fixtures' | 'cups' | 'independentDomesticSeasons'>;

/** Mark a domestic year ready for rollover exactly once. This is metadata
 * only: no awards, promotions, fixture resets or financial effects occur. */
export function markIndependentDomesticCompletion(s: IndependentState, leagueId: string): boolean {
  const record = independentDomesticYear(s, leagueId);
  if (record.finalizedYear === record.year || !domesticSeasonReadiness(s, leagueId).ready) return false;
  (s.independentDomesticSeasons ??= {})[leagueId] = { ...record, finalizedYear: record.year };
  return true;
}

/** Advance only the ledger, after the caller has replaced the completed
 * season's schedule with a fresh, unplayed season. Reject stale results. */
export function advanceIndependentDomesticYear(s: IndependentState, leagueId: string): boolean {
  const record = independentDomesticYear(s, leagueId);
  if (record.finalizedYear !== record.year) return false;
  const related = new Set([leagueId, ...Object.values(s.comps).filter(c => c.leagueId === leagueId && (c.kind === 'title' || c.kind === 'playoff')).map(c => c.id)]);
  const regular = s.fixtures.filter(f => f.comp === leagueId);
  if (!regular.length || s.fixtures.some(f => related.has(f.comp) && f.result) || [...related].some(id => s.cups[id])) return false;
  (s.independentDomesticSeasons ??= {})[leagueId] = { year: record.year + 1 };
  return true;
}
