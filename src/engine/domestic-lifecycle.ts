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
