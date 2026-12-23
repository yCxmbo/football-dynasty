import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { compInfo } from './competitions';
import { newGame, playMatchday, seasonOver } from './game';
import { squadOf } from './index';
import { pickLineup } from './match';
import { quickFor, setDetail } from './prefs';
import { defensiveRatingBonus, quickInjuryWeight, quickResult, quickRotationEligible, quickRotationPropensity } from './quickmatch';
import { createRng } from './rng';
import { effectOf } from './weather';

const game = () => {
  const w = builtinWorld();
  return newGame({ seed: 12, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('the quick model', () => {
  it('plays only computer matches in other countries’ leagues and cups and your country’s other divisions, unless you follow every league', () => {
    const s = game();
    const comps = Object.values(s.comps);
    const home = comps.find((c) => c.id === s.clubs[s.userClubId].league)!;
    const lower = comps.find((c) => c.kind === 'league' && c.country === s.clubs[s.userClubId].country && c.id !== home.id);
    const cup = comps.find((c) => c.kind === 'cup' && c.country === s.clubs[s.userClubId].country);
    if (lower) expect(quickFor(s, lower)).toBe(true);
    if (cup) expect(quickFor(s, cup)).toBe(false);
    const abroad = comps.find((c) => c.kind === 'league' && c.country !== s.clubs[s.userClubId].country)!;
    const cont = comps.find((c) => c.kind === 'continental');
    expect(quickFor(s, home)).toBe(false);
    expect(quickFor(s, abroad)).toBe(true);
    if (cont) expect(quickFor(s, cont)).toBe(false);
    setDetail(s, 'full');
    expect(quickFor(s, abroad)).toBe(false);
  });

  it('a result has the full engine’s shape: score, ratings for everyone who played, stats and fitness', () => {
    const s = game();
    const clubs = Object.values(s.clubs).filter((c) => c.league && c.country !== s.clubs[s.userClubId].country).slice(0, 2);
    const side = (id: string) => { const sq = squadOf(s, id); const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]); return { id, xi, bench: sq.filter((p) => !xi.includes(p) && p.squad === 'First team').slice(0, 9), formation: '4-3-3' as const, boost: 1 }; };
    let goals = 0, homeW = 0, awayW = 0;
    for (let i = 0; i < 400; i++) {
      const { result: r, conditions } = quickResult(createRng(i + 1), side(clubs[0].id), side(clubs[1].id), { weather: effectOf(undefined) });
      expect(r.scoreStates).toBeUndefined();
      goals += r.score[0] + r.score[1];
      if (r.score[0] > r.score[1]) homeW++; else if (r.score[1] > r.score[0]) awayW++;
      expect(r.ratings.home.length).toBeGreaterThanOrEqual(11);
      expect(r.ratings.home.reduce((a, x) => a + x.goals, 0)).toBe(r.score[0]);
      expect(r.events.filter((e) => e.type === 'goal').length).toBe(r.score[0] + r.score[1]);
      for (const x of [...r.ratings.home, ...r.ratings.away]) { expect(x.rating).toBeGreaterThanOrEqual(4.5); expect(x.rating).toBeLessThanOrEqual(10); expect(conditions[x.playerId]).toBeLessThanOrEqual(100); }
    }
    expect(goals / 400).toBeGreaterThan(2);
    expect(goals / 400).toBeLessThan(4);
    expect(homeW).toBeGreaterThan(awayW * 0.8);
  });


  it('uses up to five substitutions across the same 2-2-1 windows as the full match engine', () => {
    const s = game();
    const clubs = Object.values(s.clubs).filter((c) => c.league && c.country !== s.clubs[s.userClubId].country).slice(0, 2);
    const side = (id: string) => {
      const sq = squadOf(s, id);
      const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]);
      const bench = sq.filter((p) => !xi.includes(p) && p.squad === 'First team').slice(0, 9);
      for (const p of xi) p.condition = 35;
      for (const p of bench) p.condition = 100;
      return { id, xi, bench, formation: '4-3-3' as const, boost: 1 };
    };
    let maximum = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const { result } = quickResult(createRng(seed), side(clubs[0].id), side(clubs[1].id), { weather: effectOf(undefined) });
      for (const ratings of [result.ratings.home, result.ratings.away]) {
        const changes = ratings.filter((p) => p.subbedOn !== undefined).length;
        expect(changes).toBeLessThanOrEqual(5);
        if (!ratings.some((p) => p.injured)) {
          const minutes = ratings.filter((p) => p.subbedOn !== undefined).map((p) => p.subbedOn);
          expect(minutes.every((m) => m === 60 || m === 70 || m === 80)).toBe(true);
          for (const [minute, limit] of [[60, 2], [70, 2], [80, 1]]) {
            expect(minutes.filter((m) => m === minute).length).toBeLessThanOrEqual(limit);
          }
          if (changes === 5) expect([...minutes].sort((a, b) => a! - b!)).toEqual([60, 60, 70, 70, 80]);
        }
        maximum = Math.max(maximum, changes);
      }
    }
    expect(maximum).toBe(5);
  });

  it('prefers fresh suitable replacements and avoids clearly weaker tactical changes', () => {
    const s = game();
    const clubs = Object.values(s.clubs).filter((c) => c.league).slice(0, 2);
    const side = (id: string) => {
      const sq = squadOf(s, id);
      const xi = pickLineup(sq, '4-3-3').map((x) => ({ ...s.players[x], condition: 40, ability: 100 }));
      const ids = new Set(xi.map((p) => p.id));
      const bench = sq.filter((p) => !ids.has(p.id) && p.squad === 'First team').slice(0, 9);
      return { id, xi, bench, formation: '4-3-3' as const, boost: 1 };
    };
    const home = side(clubs[0].id), away = side(clubs[1].id);
    const strong = { ...home, bench: home.bench.map((p) => ({ ...p, condition: 100, ability: 200 })) };
    const weak = { ...home, bench: home.bench.map((p) => ({ ...p, condition: 100, ability: 1 })) };
    let strongChanges = 0;
    for (let seed = 1; seed <= 60; seed++) {
      for (const [team, stronger] of [[strong, true], [weak, false]] as const) {
        const { result } = quickResult(createRng(seed), team, away, { weather: effectOf(undefined) });
        const ratings = result.ratings.home;
        if (ratings.some((r) => r.injured)) continue;
        const changes = ratings.filter((r) => r.subbedOn !== undefined).length;
        if (stronger) strongChanges += changes;
        else expect(changes).toBe(0);
      }
    }
    expect(strongChanges).toBeGreaterThan(0);
  });

  it('credits goals only to players on the pitch, including substitutes', () => {
    const s = game();
    const clubs = Object.values(s.clubs).filter((c) => c.league && c.country !== s.clubs[s.userClubId].country).slice(0, 2);
    const side = (id: string) => {
      const sq = squadOf(s, id);
      const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]);
      const bench = sq.filter((p) => !xi.includes(p) && p.squad === 'First team').slice(0, 9);
      for (const p of xi) p.condition = 45;
      for (const p of bench) p.condition = 100;
      return { id, xi, bench, formation: '4-3-3' as const, boost: 1 };
    };
    const home = side(clubs[0].id), away = side(clubs[1].id);
    let substituteGoals = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const { result } = quickResult(createRng(seed), home, away, { weather: effectOf(undefined) });
      for (const [i, ratings] of [result.ratings.home, result.ratings.away].entries()) {
        const events = result.events.filter((e) => e.type === 'goal' && e.side === (i === 0 ? 'home' : 'away'));
        expect(events.length).toBe(result.score[i]);
        expect(ratings.reduce((n, r) => n + r.goals, 0)).toBe(result.score[i]);
        expect(ratings.reduce((n, r) => n + r.assists, 0)).toBeLessThanOrEqual(result.score[i]);
        for (const r of ratings) {
          const scored = events.filter((e) => e.playerId === r.playerId);
          expect(scored.length).toBe(r.goals);
          for (const goal of scored) {
            expect(goal.minute).toBeGreaterThanOrEqual(r.subbedOn ?? 0);
            if (r.subbedOff !== undefined) expect(goal.minute).toBeLessThan(r.subbedOff);
            if (r.subbedOn !== undefined) substituteGoals++;
          }
        }
      }
    }
    expect(substituteGoals).toBeGreaterThan(0);
  });

  it('preserves playing intervals and substitution limits when injuries occur', () => {
    const s = game();
    const clubs = Object.values(s.clubs).filter((c) => c.league && c.country !== s.clubs[s.userClubId].country).slice(0, 2);
    const side = (id: string, benchSize: number) => {
      const sq = squadOf(s, id);
      const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]);
      const bench = sq.filter((p) => !xi.includes(p) && p.squad === 'First team').slice(0, benchSize);
      for (const p of xi) p.condition = 40;
      for (const p of bench) p.condition = 100;
      return { id, xi, bench, formation: '4-3-3' as const, boost: 1 };
    };
    const home = side(clubs[0].id, 9), away = side(clubs[1].id, 0);
    let injuries = 0, unreplaced = 0;
    for (let seed = 1; seed <= 400; seed++) {
      const { result } = quickResult(createRng(seed), home, away, { weather: effectOf(undefined) });
      for (const [i, ratings] of [result.ratings.home, result.ratings.away].entries()) {
        const incoming = ratings.filter((r) => r.subbedOn !== undefined);
        expect(incoming.length).toBeLessThanOrEqual(i === 0 ? 5 : 0);
        expect(new Set(ratings.map((r) => r.playerId)).size).toBe(ratings.length);
        for (const r of ratings) {
          expect(r.minutes).toBe((r.subbedOff ?? 90) - (r.subbedOn ?? 0));
          expect(r.minutes).toBeGreaterThanOrEqual(0);
          if (r.injured) {
            injuries++;
            expect(r.subbedOff).toBeDefined();
            if (i === 1) unreplaced++;
          }
          if (r.card === 'red') expect(result.events.some((e) => e.type === 'red' && e.playerId === r.playerId && e.minute === r.subbedOff)).toBe(true);
        }
        for (const minute of [10, 30, 60, 70, 80, 85, 90]) {
          const active = ratings.filter((r) => (r.subbedOn ?? 0) <= minute && (r.subbedOff === undefined || minute < r.subbedOff));
          expect(active.length).toBeLessThanOrEqual(11);
        }
      }
    }
    expect(injuries).toBeGreaterThan(0);
    expect(unreplaced).toBeGreaterThan(0);
  });

  it('a season with the fast setting plays every fixture, at home and abroad', () => {
    const s = game();
    for (let g = 0; !seasonOver(s) && !s.career?.sacked && g < 500; g++) playMatchday(s);
    const detailedAI=s.fixtures.find(f=>f.result?.tacticalSnapshot?.model==='live'&&f.homeId!==s.userClubId&&f.awayId!==s.userClubId);
    expect(detailedAI?.result?.scoreStates).toBeDefined();
    expect(detailedAI?.result?.analysis).toBeUndefined();
    const quick=s.fixtures.find(f=>f.result?.tacticalSnapshot?.model==='quick');
    expect(quick).toBeDefined();
    expect(quick?.result?.scoreStates).toBeUndefined();
    const unplayed = s.fixtures.filter((f) => !f.result);
    expect(unplayed).toHaveLength(0);
    const abroad = s.fixtures.filter((f) => compInfo(s, f.comp).kind === 'league' && compInfo(s, f.comp).country !== s.clubs[s.userClubId].country);
    expect(abroad.length).toBeGreaterThan(0);
    // players abroad still collect goals and appearances
    expect(Object.values(s.players).some((p) => s.clubs[p.clubId]?.country !== s.clubs[s.userClubId].country && p.current.goals >= 10)).toBe(true);
  });
});

describe('position-specific quick-match ratings', () => {
  it('rewards clean defensive stints proportionally to time played', () => {
    expect(defensiveRatingBonus('GK', 90, 0)).toBeCloseTo(0.4);
    expect(defensiveRatingBonus('CB', 45, 0)).toBeCloseTo(0.16);
    expect(defensiveRatingBonus('RB', 30, 0)).toBeCloseTo(0.4 * 0.8 / 3);
    expect(defensiveRatingBonus('DM', 90, 0)).toBeCloseTo(0.16);
    expect(defensiveRatingBonus('CB', 0, 0)).toBe(0);
    expect(defensiveRatingBonus('ST', 90, 0)).toBe(0);
  });
  it('penalizes defensive concessions with bounded, position-specific adjustments', () => {
    expect(defensiveRatingBonus('GK', 90, 3)).toBeCloseTo(-0.18);
    expect(defensiveRatingBonus('CB', 90, 3)).toBeCloseTo(-0.144);
    expect(defensiveRatingBonus('DM', 90, 3)).toBeCloseTo(-0.072);
    expect(defensiveRatingBonus('GK', 90, 10)).toBeCloseTo(-0.3);
    expect(defensiveRatingBonus('AM', 90, 3)).toBe(0);
  });
});

describe('quick-match injury exposure', () => {
  it('matches the detailed engine fatigue and proneness multipliers', () => {
    expect(quickInjuryWeight(100, 10)).toBeCloseTo(1);
    expect(quickInjuryWeight(70, 10)).toBeCloseTo(1);
    expect(quickInjuryWeight(69, 10)).toBeCloseTo(1.8);
    expect(quickInjuryWeight(50, 20)).toBeGreaterThan(quickInjuryWeight(50, 1));
  });
});

describe('quick rotation calibration', () => {
  it('allows a modest quality tradeoff for a fresher player later in the match', () => {
    expect(quickRotationEligible(60, 80, 100, 85, 95)).toBe(false);
    expect(quickRotationEligible(70, 80, 100, 85, 95)).toBe(true);
    expect(quickRotationEligible(80, 78, 100, 80, 95)).toBe(true);
  });
  it('rejects unneeded changes, tired replacements and major quality losses', () => {
    expect(quickRotationEligible(60, 90, 100, 120, 100)).toBe(false);
    expect(quickRotationEligible(70, 75, 100, 120, 78)).toBe(false);
    expect(quickRotationEligible(80, 50, 100, 60, 100)).toBe(false);
    expect(quickRotationEligible(80, 50, 100, 75, 100)).toBe(true);
  });
});

describe('quick rotation discretion', () => {
  it('prioritizes severely fatigued starters and bounds routine rotation', () => {
    expect(quickRotationPropensity(54)).toBe(1);
    expect(quickRotationPropensity(75)).toBeCloseTo(0.2);
    expect(quickRotationPropensity(60)).toBeGreaterThan(quickRotationPropensity(80));
    expect(quickRotationPropensity(55)).toBeLessThanOrEqual(0.26);
  });
});
