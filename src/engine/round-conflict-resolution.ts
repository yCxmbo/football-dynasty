import { cancelConflictingTestimonials } from './testimonials';
import type { GameState } from './types';
import { fixtureConflicts } from './fixture-conflict-audit';
import { postponeLeagueRound } from './calendar-postponement';

export function resolveRoundConflicts(s: GameState): number {
  cancelConflictingTestimonials(s);
  // Only consider known future conflicts; cup and playoff dates remain fixed.
  const byId = new Map(s.fixtures.map(f => [f.id, f]));
  const conflicts = fixtureConflicts(s.fixtures);
  const candidates = new Map<string, { league: string; round: string }>();
  for (const conflict of conflicts) {
    const a = byId.get(conflict.firstFixtureId);
    const b = byId.get(conflict.secondFixtureId);
    if (!a || !b) continue;
    for (const [f, other] of [[a, b], [b, a]]) {
      if (s.comps[f.comp]?.kind !== 'league' || s.comps[other.comp]?.kind === 'league' || f.matchday <= s.matchday) continue;
      candidates.set(JSON.stringify([f.comp, f.round]), { league: f.comp, round: f.round });
    }
  }
  let moved = 0;
  for (const { league, round } of candidates.values()) {
    const source = s.calendar.find(slot => slot.entries.some(e => e.comp === league && e.round === round));
    if (!source) continue;
    const ids = new Set(s.fixtures.filter(f => f.comp === league && f.round === round).map(f => f.id));
    if (!fixtureConflicts(s.fixtures).some(c => ids.has(c.firstFixtureId) || ids.has(c.secondFixtureId))) continue;
    for (const target of s.calendar) {
      if (target.index <= source.index || target.week !== source.week) continue;
      if (postponeLeagueRound(s, league, round, target.index)) { moved++; break; }
    }
  }
  return moved;
}
