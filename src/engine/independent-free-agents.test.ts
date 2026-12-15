import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { FREE_AGENT, type GameState } from './types';
import { settleIndependentFreeAgents } from './independent-free-agents';

describe('independent free-agent lifecycle', () => {
  it('ages free agents once, preserves retirement history and leaves employed players alone', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    s.today = '2027-06-01';
    const league = s.clubs[s.userClubId].league!;
    s.independentDomesticSeasons = { [league]: { year: s.year } };
    const [young, old, already, employed] = Object.values(s.players).filter(p => p.clubId === s.userClubId && !p.loan && !p.preContract);
    for (const p of [young, old, already]) { p.clubId = FREE_AGENT; p.ability = 190; p.potential = 195; }
    young.age = 20; old.age = 31; already.age = 21;
    already.independentDevelopmentYear = 2027;
    const employedAge = employed.age;
    expect(settleIndependentFreeAgents(s)).toBe(true);
    expect(s.players[young.id]?.age).toBe(21);
    expect(s.players[already.id]?.age).toBe(21);
    expect(s.players[old.id]).toBeUndefined();
    expect(s.retiredPlayerArchive?.[old.id]?.age).toBe(32);
    expect(employed.age).toBe(employedAge);
    const loaded = JSON.parse(JSON.stringify(s)) as GameState;
    expect(settleIndependentFreeAgents(loaded)).toBe(false);
    expect(loaded.players[young.id].age).toBe(21);
    loaded.today = '2028-06-01';
    expect(settleIndependentFreeAgents(loaded)).toBe(true);
    expect(loaded.players[young.id]?.age).toBe(22);
  });
  it('does not process legacy careers', () => {
    const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
    const before = JSON.stringify(s);
    expect(settleIndependentFreeAgents(s)).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
});
