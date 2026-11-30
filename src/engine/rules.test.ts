import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { makeOffer, wageDemand, expectedRole } from './transfers';
import { newGame } from './game';
import { costRatio, judgeSpending, strikesOf, transferBanned } from './rules';
import { FREE_AGENT } from './types';

const game = () => {
  const w = builtinWorld();
  return newGame({ seed: 41, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};
/** Pushes your squad cost over the limit (everyone's wage up). */
const overspend = (s: ReturnType<typeof game>) => { for (const p of Object.values(s.players)) if (p.clubId === s.userClubId) p.wage *= 3; };

describe('spending rules', () => {
  it('the ratio adds up: wages and a third of net transfer spend, against income', () => {
    const s = game();
    const r = costRatio(s, s.userClubId);
    expect(r.ratio).toBeCloseTo((r.wages + r.transfers) / r.income, 6);
    expect(r.ratio).toBeGreaterThan(0.3);
    expect(r.ratio).toBeLessThan(r.limit); // a new career starts within the rules
    s.ledger.expenses.transfers += 30_000_000;
    expect(costRatio(s, s.userClubId).transfers).toBe(10_000_000);
  });

  it('season after season over the limit: a warning, a fine, a transfer ban, then points', () => {
    const s = game();
    overspend(s);
    const levels = [1, 2, 3, 4].map(() => judgeSpending(s).find((v) => v.clubId === s.userClubId)!);
    expect(levels.map((v) => v.level)).toEqual([1, 2, 3, 4]);
    expect(levels[0].fine).toBeUndefined();
    expect(levels[1].fine).toBeGreaterThan(0);
    expect(levels[2].banUntil).toBeDefined();
    expect(levels[3].deduction).toBe(6);
    expect(s.deductions?.[s.userClubId]).toBe(6);
    // a season within the limit steps back down
    for (const p of Object.values(s.players)) if (p.clubId === s.userClubId) p.wage = Math.round(p.wage / 3);
    judgeSpending(s);
    expect(strikesOf(s, s.userClubId)).toBe(3);
  });

  it('a transfer ban stops buying (selling is fine)', () => {
    const s = game();
    s.rules = { strikes: {}, bans: { [s.userClubId]: '2099-12-31' } };
    expect(transferBanned(s, s.userClubId, '2030-01-01')).toBe(true);
    const p = Object.values(s.players).find((x) => x.clubId !== s.userClubId && x.clubId !== FREE_AGENT && s.clubs[x.clubId]?.league && !x.loan)!;
    s.today = s.calendar[0].date; // pre-season: the summer window is open
    const r = makeOffer(s, p.id, { fee: p.value * 3, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: wageDemand(s, p) * 2, years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time' });
    expect(r.status).toBe('rejected');
    expect(r.message).toMatch(/Transfer ban/);
  });

  it('computer clubs over the limit are fined once, then cut their wages and start again', () => {
    const s = game();
    const ai = Object.values(s.clubs).find((c) => c.league === 'eng1' && c.id !== s.userClubId)!;
    for (const p of Object.values(s.players)) if (p.clubId === ai.id) p.wage *= 3;
    const budget = ai.wageBudget;
    judgeSpending(s);
    const v = judgeSpending(s).find((x) => x.clubId === ai.id)!;
    expect(v.fine).toBeGreaterThan(0);
    expect(ai.wageBudget).toBeLessThan(budget);
    expect(strikesOf(s, ai.id)).toBe(0);
    expect(s.rules!.bans[ai.id]).toBeUndefined();
  });
});
