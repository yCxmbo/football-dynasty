import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, startNewSeason, totalMatchdays } from './game';
import { legacyOf, rankOf } from './legacy';
import { career } from './career';

describe('legacy', () => {
  it('scores seasons, trophies, promotions, legends and loyalty, and lists them on a timeline', () => {
    const s = newGame({ seed: 4, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    career(s);
    const name = s.clubs.ash.name;
    const div = s.world.leagues.find((l) => l.id === s.clubs.ash.league)!.name;
    expect(legacyOf(s).score).toBe(0);
    const rec = (season: string, pos: number, extra = {}) => ({ season, division: div, pos, pts: 60, champion: pos === 1 ? name : 'Other', manager: 'T', isYou: true, ...extra });
    s.history.ash = [rec('2025/26', 1), rec('2026/27', 3, { movement: 'promoted' })];
    s.history.other = [{ ...rec('2025/26', 2), manager: 'AI manager', isYou: false }];
    s.manager.trophies = [`${div} 2025/26`];
    (s.trophies.ash ??= []).push({ name: div, tier: 'league', seasons: ['2025/26'] });
    s.legends = [{ name: 'Old Hand', nationality: 'ENG', clubId: 'ash', club: name, apps: 300, goals: 10, retired: 2026, attrs: {}, awards: 0 }];
    s.career!.spells[0].from = 2020; s.year = 2027;
    const l = legacyOf(s);
    expect(l.counts.seasons).toBe(2);
    expect(l.counts.trophies).toBe(1);
    expect(l.counts.promotions).toBe(1);
    expect(l.parts.trophies).toBeGreaterThanOrEqual(85);
    expect(l.parts.loyalty).toBe((7 - 4) * 8);
    expect(l.score).toBe(Object.values(l.parts).reduce((a, b) => a + b, 0));
    expect(l.events[0].season).toBe('2027/28'); // newest first
    expect(l.events.map((e) => e.kind)).toEqual(expect.arrayContaining(['trophy', 'promoted', 'legend', 'loyalty', 'joined', 'finish']));
    // another manager's seasons don't count
    s.managerName = 'Someone else';
    expect(legacyOf(s).counts.seasons).toBe(0);
  });
  it('ranks climb with the score', () => {
    expect(rankOf(0).title).toBe('Newcomer');
    expect(rankOf(0).next?.at).toBe(80);
    expect(rankOf(5000).title).toBe('Legend of the game');
    expect(rankOf(5000).next).toBeUndefined();
  });
  it('a real season played gives a score without touching the save', () => {
    const s = newGame({ seed: 9, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const W = totalMatchdays(s);
    for (let i = 0; i < W; i++) playMatchday(s);
    startNewSeason(s);
    const before = JSON.stringify(s);
    const l = legacyOf(s);
    expect(JSON.stringify(s)).toBe(before);
    expect(l.counts.seasons).toBe(1);
    expect(l.score).toBeGreaterThan(10);
    expect(l.seasons.length).toBeGreaterThanOrEqual(1);
  }, 120000);
});
