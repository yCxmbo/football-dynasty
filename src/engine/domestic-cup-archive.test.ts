import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { snapshotDomesticCup, archiveDomesticCups } from './domestic-cup-archive';
import type { GameState } from './types';

describe('domestic cup archive', () => {
  it('archives completed cup results by explicit year and rejects incomplete batches', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const cup = Object.values(s.comps).find(c => c.kind === 'cup' && s.fixtures.some(f => f.comp === c.id))!;
    expect(snapshotDomesticCup(s, cup.id, 2028)).toBeUndefined();
    const f = s.fixtures.find(f => f.comp === cup.id)!;
    const finalSlot = s.calendar.find(slot => slot.entries.some(e => e.comp === cup.id && e.round === 'Final'))!;
    const result = { score: [2, 1] } as NonNullable<GameState['fixtures'][number]['result']>;
    for (const match of s.fixtures.filter(x => x.comp === cup.id)) match.result = result;
    if (f.round !== 'Final') s.fixtures.push({ ...f, id: 'test-final', round: 'Final', matchday: finalSlot.index, date: finalSlot.date, result });
    s.cups[cup.id] = { round: 0, alive: [f.homeId], exits: {}, winner: f.homeId, runnerUp: f.awayId };
    s.matchday = s.calendar.length + 1;
    expect(archiveDomesticCups(s, new Set([cup.id, 'unknown']), 2028)).toBe(false);
    expect(s.domesticCupArchive).toBeUndefined();
    const original = JSON.stringify(s.fixtures);
    expect(archiveDomesticCups(s, new Set([cup.id]), 2028)).toBe(true);
    expect(JSON.stringify(s.fixtures)).toBe(original);
    const archived = s.domesticCupArchive![cup.id][2028];
    expect(archived.state.winner).toBe(f.homeId);
    expect(archived.matches.find(m => m.round === 'Final')?.score).toEqual([2, 1]);
    f.result = { ...result, score: [9, 0] };
    s.cups[cup.id].winner = f.awayId;
    expect(archived.state.winner).toBe(f.homeId);
    expect(archived.matches[0].score).toEqual([2, 1]);
    expect(archiveDomesticCups(s, new Set([cup.id]), 2028)).toBe(false);
    expect(JSON.parse(JSON.stringify(s)).domesticCupArchive[cup.id][2028]).toEqual(archived);
  });
});
