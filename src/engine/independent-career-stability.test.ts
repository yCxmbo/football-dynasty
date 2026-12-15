import { describe, expect, it } from 'vitest';
import { compactJSON, expandJSON } from '../savecodec';
import { newGame, playMatchday, seasonOver, today } from './game';
import { career, moveTo } from './career';
import { clubsInLeague } from './competitions';
import { hasIndependentLiveCalendar } from './live-independent-rollover';
import { independentRolloverCandidates } from './independent-rollover-controller';
import { createRng } from './rng';
import { FREE_AGENT, type GameState } from './types';

function assertIntegrity(s: GameState) {
  expect(hasIndependentLiveCalendar(s)).toBe(true);
  const dates = s.calendar.map(slot => slot.date);
  expect(dates).toEqual([...new Set(dates)].sort());
  expect(s.calendar.map(slot => slot.index)).toEqual(dates.map((_, i) => i + 1));
  expect(new Set(s.fixtures.map(f => f.id)).size).toBe(s.fixtures.length);
  for (const f of s.fixtures) {
    const slot = s.calendar[f.matchday - 1];
    expect(slot?.date, f.id).toBe(f.date);
    expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round), f.id).toBe(true);
    if (f.matchday < s.matchday) expect(f.result, f.id).toBeDefined();
  }
  for (const c of Object.values(s.clubs)) {
    expect([c.balance, c.transferBudget, c.wageBudget].every(Number.isFinite), c.id).toBe(true);
  }
  for (const p of Object.values(s.players)) {
    expect(p.clubId === FREE_AGENT || !!s.clubs[p.clubId], p.id).toBe(true);
    expect([p.age, p.ability, p.value, p.wage].every(Number.isFinite), p.id).toBe(true);
  }
}

describe('experimental independent career stability', () => {
  it('completes three independent seasons for every domestic and continental competition', () => {
    let s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Stability', currency: 'EUR', experimentalIndependentRollover: true });
    const sizes = new Map(s.world.leagues.map(l => [l.id, clubsInLeague(s, l.id).length]));
    const start = today(s);
    const initialYear = s.year;
    let steps = 0;
    let stop = 'step limit';
    assertIntegrity(s);
    const target = initialYear + 3;
    const reachedTarget = () =>
      s.world.leagues.every(l => (s.independentDomesticSeasons?.[l.id]?.year ?? 0) >= target) &&
      Object.values(s.comps).filter(c => c.kind === 'continental').every(c => (s.independentContinentalSeasons?.[c.id]?.year ?? 0) >= target);
    while (steps < 500) {
      if (career(s).sacked) {
        const offer = career(s).offers[0];
        expect(offer, 'dismissed manager must have an offer').toBeDefined();
        moveTo(s, createRng(s.seed + steps), offer.clubId, 'moved');
      }
      career(s).trust = 100;
      const before = today(s);
      const old = s.calendar[s.matchday - 1]?.date;
      playMatchday(s);
      steps++;
      expect(today(s) >= before).toBe(true);
      if (old && today(s) > old && !seasonOver(s)) {
        expect(s.calendar[s.matchday - 1].date >= today(s)).toBe(true);
      }
      if (steps % 20 === 0 || seasonOver(s)) {
        assertIntegrity(s);
        for (const [id, size] of sizes) expect(clubsInLeague(s, id).length, id).toBe(size);
        const json = compactJSON(s);
        s = expandJSON(json);
        expect(compactJSON(s)).toBe(json);
        expect(s.year).toBe(initialYear);
      }
      if (seasonOver(s)) { stop = 'calendar exhausted'; break; }
      if (reachedTarget()) { stop = 'three completed seasons'; break; }
    }
    assertIntegrity(s);
    expect(steps).toBeGreaterThan(0);
    const candidates = independentRolloverCandidates(s);
    console.log('INDEPENDENT_CAREER_STABILITY ' + JSON.stringify({
      start, end: today(s), steps, stop,
      domesticYears: s.independentDomesticSeasons,
      continentalYears: s.independentContinentalSeasons,
      domesticArchives: Object.fromEntries(Object.entries(s.domesticCompetitionArchive ?? {}).map(([id, years]) => [id, Object.keys(years)])),
      continentalArchives: Object.fromEntries(Object.entries(s.continentalCompetitionArchive ?? {}).map(([id, years]) => [id, Object.keys(years)])),
      deferredCandidates: candidates,
      players: Object.keys(s.players).length,
      retiredPlayers: Object.keys(s.retiredPlayerArchive ?? {}).length,
    }));
    expect(stop).toBe('three completed seasons');
    expect(seasonOver(s)).toBe(false);
    expect(reachedTarget()).toBe(true);
    for (const country of new Set(s.world.leagues.map(l => l.country))) {
      for (let year = initialYear; year < target; year++) {
        expect(s.domesticCompetitionArchive?.[country]?.[year], country + ':' + year).toBeDefined();
      }
    }
    for (const c of Object.values(s.comps).filter(c => c.kind === 'continental')) {
      for (let year = initialYear; year < target; year++) {
        expect(s.continentalCompetitionArchive?.[c.id]?.[year], c.id + ':' + year).toBeDefined();
        expect(s.continentalPrizeSettlements?.[c.id]?.[year], c.id + ':' + year).toBeDefined();
      }
    }
  }, 360_000);
});
