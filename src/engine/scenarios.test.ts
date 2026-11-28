import { describe, expect, it } from 'vitest';
import { leagueTable, newGame, playMatchday, totalMatchdays } from './game';
import { makeOffer } from './transfers';

describe('challenge scenarios', () => {
  it('great escape: a 15-point deduction this season only, graded at the end', () => {
    const s = newGame({ seed: 12, userClubId: 'ash', managerName: 'T', currency: 'EUR', scenario: 'escape' });
    expect(leagueTable(s).find((r) => r.clubId === 'ash')!.pts).toBe(-15);
    for (let i = 0, n = totalMatchdays(s); i < n; i++) playMatchday(s);
    expect(s.scenario!.grade).toMatch(/^[A-E]$/);
    expect(s.inbox.some((m) => m.subject.startsWith('Great escape: grade'))).toBe(true);
  }, 60_000);
  it('crisis starts in debt with no budget; youth project blocks older signings', () => {
    const c = newGame({ seed: 12, userClubId: 'ash', managerName: 'T', currency: 'EUR', scenario: 'crisis' });
    expect(c.clubs.ash.balance).toBeLessThan(0);
    expect(c.clubs.ash.transferBudget).toBe(0);
    const y = newGame({ seed: 12, userClubId: 'ash', managerName: 'T', currency: 'EUR', scenario: 'youth' });
    y.today = `${y.year}-08-10`;
    const old = Object.values(y.players).find((p) => p.clubId !== 'ash' && p.age > 25 && y.clubs[p.clubId])!;
    expect(makeOffer(y, old.id, { fee: 1, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: 1, years: 1, signingBonus: 0, releaseClause: 0, agentFee: 0, role: 'Squad player', contractType: 'full-time' }).message).toMatch(/Youth project/);
  });
});
