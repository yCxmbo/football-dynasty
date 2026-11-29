import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { seasonCardData } from './seasoncard';
import { buildReview } from './seasonreview';

describe('season card', () => {
  it('sums up the season: position, a table excerpt around you, top players and results that mattered', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 6, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'Alex Boss', currency: 'EUR', world: w, source: 'builtin' });
    for (let g = 0; !seasonOver(s) && !s.career?.sacked && g < 500; g++) playMatchday(s);
    const r = buildReview(s)!;
    const c = seasonCardData(s, r, true, true);
    expect(c.club.id).toBe(s.userClubId);
    expect(c.pos).toBe(r.pos);
    expect(c.finished).toBe(true);
    expect(c.manager).toBe('Alex Boss');
    expect(c.table).toHaveLength(7);
    expect(c.table!.filter((x) => x.us)).toHaveLength(1);
    expect(c.table!.map((x) => x.pos)).toEqual(Array.from({ length: 7 }, (_, i) => c.table![0].pos + i));
    expect(c.results.length).toBeGreaterThan(0);
    expect(c.results.length).toBeLessThanOrEqual(3);
    for (const x of c.results) expect(x).toMatch(/^[WDL] \d+-\d+/);
    if (r.scorers[0]) expect(c.scorer!.goals).toBe(r.scorers[0].goals);
    // trophies won this season show on the card
    for (const t of s.manager.trophies.filter((x) => x.endsWith(r.season))) expect(c.trophies).toContain(t.replace(` ${r.season}`, ''));
    // an archived season: no table or results, but the same headline
    startNewSeason(s);
    const old = s.reviews?.[0];
    if (old) { const a = seasonCardData(s, old, false, true); expect(a.table).toBeUndefined(); expect(a.pos).toBe(old.pos); expect(a.finished).toBe(true); }
  });
});
