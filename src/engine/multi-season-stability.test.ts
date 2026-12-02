import { describe, expect, it } from 'vitest';
import { compactJSON, expandJSON } from '../savecodec';
import { clubsInLeague } from './competitions';
import { career, moveTo } from './career';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { createRng } from './rng';
import { FREE_AGENT } from './types';

describe('multi-season career stability', () => {
  it('completes three seasons, replenishes squads and preserves a resumable save', () => {
    let s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Stability', currency: 'EUR' });
    const initialYear = s.year;
    const initialPopulation = Object.keys(s.players).length;
    const leagueSizes = new Map(s.world.leagues.map((l) => [l.id, clubsInLeague(s, l.id).length]));
    const initialClubs = Object.keys(s.clubs).sort();
    const report: Array<Record<string, number>> = [];
    const resumeManager = () => {
      const c = career(s);
      if (c.sacked) {
        const offer = c.offers[0];
        expect(offer, 'a dismissed manager must have a new job offer').toBeDefined();
        moveTo(s, createRng(s.year + s.matchday), offer.clubId, 'moved');
      }
      // Isolate world progression from board performance in this stability test.
      career(s).trust = 100;
    };
    for (let season = 0; season < 3; season++) {
      let steps = 0;
      while (!seasonOver(s) && steps++ < 500) {
        resumeManager();
        playMatchday(s);
      }
      expect(seasonOver(s)).toBe(true);
      expect(s.fixtures.every((f) => !!f.result)).toBe(true);
      expect(new Set(s.fixtures.map((f) => f.id)).size).toBe(s.fixtures.length);
      const before = new Map(Object.values(s.players).map((p) => [p.id, p.age]));
      const fixtures = s.fixtures.length;
      resumeManager();
      startNewSeason(s);
      expect(s.year).toBe(initialYear + season + 1);
      expect(s.matchday).toBe(1);
      expect(Object.keys(s.clubs).sort()).toEqual(initialClubs);
      for (const [id, size] of leagueSizes) expect(clubsInLeague(s, id).length, id).toBe(size);
      expect(s.calendar.map((slot) => slot.date)).toEqual(s.calendar.map((slot) => slot.date).sort());
      const players = Object.values(s.players);
      const firstTeams = new Map<string, number>();
      for (const p of players) {
        expect(p.clubId === FREE_AGENT || !!s.clubs[p.clubId], p.id).toBe(true);
        expect(Number.isFinite(p.ability) && Number.isFinite(p.wage), p.id).toBe(true);
        if (before.has(p.id)) expect(p.age, p.id).toBe(before.get(p.id)! + 1);
        if (p.squad === 'First team') firstTeams.set(p.clubId, (firstTeams.get(p.clubId) ?? 0) + 1);
      }
      for (const c of Object.values(s.clubs)) {
        expect(firstTeams.get(c.id) ?? 0, c.id).toBeGreaterThanOrEqual(18);
        expect([c.balance, c.transferBudget, c.wageBudget].every(Number.isFinite), c.id).toBe(true);
        if (c.league) expect(s.history[c.id]?.length, c.id).toBe(season + 1);
      }
      expect(players.length).toBeGreaterThan(initialPopulation * 0.5);
      expect(players.length).toBeLessThan(initialPopulation * 2);
      report.push({ year: s.year, fixtures, players: players.length, newPlayers: players.filter((p) => !before.has(p.id)).length, departedPlayers: [...before.keys()].filter((id) => !s.players[id]).length, clubsInDebt: Object.values(s.clubs).filter((c) => c.balance < 0).length });
      // Exercise the production compact codec at every rollover, and resume from the decoded state.
      const json = compactJSON(s);
      const restored = expandJSON(json);
      expect(compactJSON(restored)).toBe(json);
      s = restored;
    }
    console.log('CAREER_STABILITY ' + JSON.stringify(report));
  }, 240_000);
});
