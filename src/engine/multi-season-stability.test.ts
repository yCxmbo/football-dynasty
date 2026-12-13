import { describe, expect, it } from 'vitest';
import { compactJSON, expandJSON } from '../savecodec';
import { clubsInLeague } from './competitions';
import { domesticSeasonReadiness } from './domestic-progress';
import type { GameState } from './types';
import { career, moveTo } from './career';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { createRng } from './rng';
import { FREE_AGENT } from './types';
import { POS_GROUP } from './ratings';
import { aiFormation } from './managers';
import { slotsOf } from './match';
import { isHuman } from './humans';

function assertCalendarIntegrity(s: GameState) {
  const dates = s.calendar.map(slot => slot.date);
  expect(dates).toEqual([...new Set(dates)].sort());
  expect(s.calendar.map(slot => slot.index)).toEqual(dates.map((_, i) => i + 1));
  const entries = new Set<string>();
  for (const slot of s.calendar) for (const e of slot.entries) {
    const key = JSON.stringify([e.comp, e.round]);
    expect(entries.has(key), key).toBe(false);
    entries.add(key);
  }
  for (const f of s.fixtures) {
    const slot = s.calendar[f.matchday - 1];
    expect(slot, f.id).toBeDefined();
    expect(slot.date, f.id).toBe(f.date);
    expect(slot.entries.some(e => e.comp === f.comp && e.round === f.round), f.id).toBe(true);
  }
}

describe('multi-season career stability', () => {
  it('completes three seasons, replenishes squads and preserves a resumable save', () => {
    let s = newGame({ seed: 73, userClubId: 'ash', managerName: 'Stability', currency: 'EUR' });
    assertCalendarIntegrity(s);
    const initialYear = s.year;
    const initialPopulation = Object.keys(s.players).length;
    const leagueSizes = new Map(s.world.leagues.map((l) => [l.id, clubsInLeague(s, l.id).length]));
    const initialClubs = Object.keys(s.clubs).sort();
    const report: Array<Record<string, number>> = [];
    const marketReport: Array<Record<string, number>> = [];
    // Capture recent-deal objects after every tick, before the bounded news list can discard them.
    const observed = new Set<NonNullable<NonNullable<typeof s.records>['deals']>[number]>();
    const seenDeals = new WeakSet<NonNullable<NonNullable<typeof s.records>['deals']>[number]>();
    const captureDeals = () => { for (const d of s.records?.deals ?? []) if (!seenDeals.has(d)) { seenDeals.add(d); observed.add(d); } };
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
        captureDeals();
      }
      expect(seasonOver(s)).toBe(true);
      assertCalendarIntegrity(s);
      for (const l of s.world.leagues) {
        expect(domesticSeasonReadiness(s, l.id).ready, l.id).toBe(true);
        expect(s.domesticSeasons?.[l.id]?.finalizedYear, l.id).toBe(s.year);
      }
      expect(s.fixtures.every((f) => !!f.result)).toBe(true);
      expect(new Set(s.fixtures.map((f) => f.id)).size).toBe(s.fixtures.length);
      const before = new Map(Object.values(s.players).map((p) => [p.id, p.age]));
      const fixtures = s.fixtures.length;
      resumeManager();
      startNewSeason(s);
      captureDeals();
      expect(s.year).toBe(initialYear + season + 1);
      expect(s.matchday).toBe(1);
      assertCalendarIntegrity(s);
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
      const clubs = Object.values(s.clubs);
      const ai = clubs.filter(c => c.league && !isHuman(s, c.id));
      const squads = new Map<string, typeof players>();
      for (const p of players) {
        if (p.squad !== 'First team' || !s.clubs[p.clubId]) continue;
        const list = squads.get(p.clubId) ?? [];
        list.push(p); squads.set(p.clubId, list);
      }
      const firstTeam = [...squads.values()].flat();
      const deals = [...observed];
      let missingStarterSlots = 0, missingDepthSlots = 0, clubsWithStarterShortage = 0;
      for (const club of ai) {
        const count: Record<string, number> = {};
        for (const p of squads.get(club.id) ?? []) count[POS_GROUP[p.pos]] = (count[POS_GROUP[p.pos]] ?? 0) + 1;
        const required: Record<string, number> = {};
        for (const pos of slotsOf(aiFormation(s, club.id))) required[POS_GROUP[pos]] = (required[POS_GROUP[pos]] ?? 0) + 1;
        let shortage = 0;
        for (const [group, n] of Object.entries(required)) {
          shortage += Math.max(0, n - (count[group] ?? 0));
          missingDepthSlots += Math.max(0, 2 * n - (count[group] ?? 0));
        }
        missingStarterSlots += shortage;
        if (shortage) clubsWithStarterShortage++;
      }
      for (const d of deals) expect(Number.isFinite(d.fee) && d.fee >= 1_000_000).toBe(true);
      for (const i of s.installments) {
        expect(!!s.clubs[i.clubId] && (!i.toClubId || !!s.clubs[i.toClubId])).toBe(true);
        expect(Number.isFinite(i.remaining) && i.remaining > 0 && Number.isFinite(i.perMatchday) && i.perMatchday > 0).toBe(true);
      }
      marketReport.push({
        year: s.year, recordedDeals: deals.length,
        recordedFees: deals.reduce((sum, d) => sum + d.fee, 0),
        distressSales: deals.filter(d => d.distress).length,
        meanFirstTeamAge: firstTeam.reduce((sum, p) => sum + p.age, 0) / firstTeam.length,
        youngFirstTeam: firstTeam.filter(p => p.age <= 21).length,
        olderFirstTeam: firstTeam.filter(p => p.age >= 30).length,
        freeAgents: players.filter(p => p.clubId === FREE_AGENT).length,
        aiClubs: ai.length, clubsWithStarterShortage, missingStarterSlots, missingDepthSlots,
        totalClubCash: clubs.reduce((sum, c) => sum + c.balance, 0),
        totalTransferBudget: clubs.reduce((sum, c) => sum + c.transferBudget, 0),
        clubsInDebt: clubs.filter(c => c.balance < 0).length,
        installmentCount: s.installments.length,
        outstandingInstallments: s.installments.reduce((sum, i) => sum + i.remaining, 0),
      });
      observed.clear();
      // Exercise the production compact codec at every rollover, and resume from the decoded state.
      const json = compactJSON(s);
      const restored = expandJSON(json);
      expect(compactJSON(restored)).toBe(json);
      s = restored;
      assertCalendarIntegrity(s);
      // Existing news entries are not new deals in the next reporting period.
      const baseline = new Set(s.records?.deals ?? []);
      // Keep a baseline separately from observed new entries across the next season.
      for (const d of baseline) seenDeals.add(d);
    }
    console.log('CAREER_STABILITY ' + JSON.stringify(report));
    console.log('TRANSFER_MARKET_CALIBRATION ' + JSON.stringify(marketReport));
  }, 240_000);
});
