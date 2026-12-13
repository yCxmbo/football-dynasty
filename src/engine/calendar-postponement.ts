import type { GameState } from './types';
import { fixtureConflicts } from './fixture-conflict-audit';

type State = Pick<GameState, 'calendar' | 'fixtures' | 'comps' | 'matchday' | 'pendingLive' | 'today'>;

/** Move a complete unplayed league round to an existing later slot in the
 * same shared week. Preserve slot indices and future knockout references.
 * Reject new recovery conflicts before committing either array. */
export function postponeLeagueRound(s: State, leagueId: string, round: string, targetIndex: number): boolean {
  if (s.comps[leagueId]?.kind !== 'league') return false;
  const source = s.calendar.find(slot => slot.entries.some(e => e.comp === leagueId && e.round === round));
  const target = s.calendar[targetIndex - 1];
  if (!source || !target || target.index !== targetIndex || source.index <= s.matchday ||
      target.index <= source.index || target.week !== source.week ||
      (s.today && source.date <= s.today) || target.entries.some(e => e.comp === leagueId)) return false;
  // Retain the ordering of every round and associated playoff.
  if (s.calendar.some(slot => slot.index > source.index && slot.index <= target.index &&
    slot.entries.some(e => e.comp === leagueId || s.comps[e.comp]?.leagueId === leagueId))) return false;
  const fixtures = s.fixtures.filter(f => f.comp === leagueId && f.round === round);
  if (!fixtures.length || fixtures.some(f => f.matchday !== source.index || f.date !== source.date || f.result || f.tv || s.pendingLive?.[f.id])) return false;
  // Do not leave a calendar slot empty: advancing an empty slot has sporting side effects.
  if (source.entries.length <= 1) return false;
  const ids = new Set(fixtures.map(f => f.id));
  const updated = s.fixtures.map(f => ids.has(f.id) ? { ...f, date: target.date, matchday: target.index } : f);
  if (fixtureConflicts(updated).some(c => ids.has(c.firstFixtureId) || ids.has(c.secondFixtureId))) return false;
  s.calendar = s.calendar.map(slot => slot === source
    ? { ...slot, entries: slot.entries.filter(e => e.comp !== leagueId || e.round !== round) }
    : slot === target ? { ...slot, entries: [...slot.entries, { comp: leagueId, round }] } : slot);
  s.fixtures = updated;
  return true;
}
