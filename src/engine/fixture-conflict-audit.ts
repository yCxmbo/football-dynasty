import type { Fixture } from './types';

type ScheduledFixture = Pick<Fixture, 'id' | 'date' | 'homeId' | 'awayId' | 'comp' | 'tv'>;
export interface FixtureConflict {
  clubId: string;
  firstFixtureId: string;
  secondFixtureId: string;
  firstCompetition: string;
  secondCompetition: string;
  gapDays: number;
}

const DAY = 86_400_000;

/** Audit actual club pairings, including TV shifts, without mutating fixtures.
 * Unknown future knockout participants cannot be checked until drawn. */
export function fixtureConflicts(fixtures: readonly ScheduledFixture[], minimumGapDays = 3): FixtureConflict[] {
  if (!Number.isSafeInteger(minimumGapDays) || minimumGapDays < 1) throw new RangeError('Invalid fixture gap');
  const byClub = new Map<string, Array<{ fixture: ScheduledFixture; time: number }>>();
  for (const fixture of fixtures) {
    const base = Date.parse(fixture.date);
    if (!Number.isFinite(base) || new Date(base).toISOString().slice(0, 10) !== fixture.date) throw new RangeError('Invalid fixture date');
    const time = base + (fixture.tv?.shift ?? 0) * DAY;
    for (const clubId of new Set([fixture.homeId, fixture.awayId])) {
      const list = byClub.get(clubId) ?? [];
      list.push({ fixture, time });
      byClub.set(clubId, list);
    }
  }
  const conflicts: FixtureConflict[] = [];
  for (const [clubId, list] of byClub) {
    list.sort((a, b) => a.time - b.time || a.fixture.id.localeCompare(b.fixture.id));
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const gapDays = (list[j].time - list[i].time) / DAY;
        if (gapDays >= minimumGapDays) break;
        const a = list[i].fixture, b = list[j].fixture;
        conflicts.push({ clubId, firstFixtureId: a.id, secondFixtureId: b.id, firstCompetition: a.comp, secondCompetition: b.comp, gapDays });
      }
    }
  }
  return conflicts;
}
