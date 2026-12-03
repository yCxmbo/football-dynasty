import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { promotionGrant, seasonFinances } from './finance';
import { leagueTableOf, roundsOf } from './competitions';

describe('promotion financial incentives', () => {
  it('pays ten percent of positive annual TV uplift only', () => {
    expect(promotionGrant(10_000_000, 30_000_000)).toBe(2_000_000);
    expect(promotionGrant(30_000_000, 10_000_000)).toBe(0);
    expect(promotionGrant(10_000_000, 10_000_000)).toBe(0);
  });
  it('credits a confirmed promotion through the existing season prize ledger', () => {
    const options = { seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' as const };
    const control = newGame(options), promoted = newGame(options);
    const from = promoted.world.leagues.find(l => l.id === promoted.clubs.ash.league)!;
    const to = promoted.world.leagues.find(l => l.id !== from.id)!;
    const annual = from.tv * roundsOf(promoted, from.id);
    to.tv = Math.ceil((annual + 10_000_000) / roundsOf(promoted, to.id));
    const grant = promotionGrant(annual, to.tv * roundsOf(promoted, to.id));
    const a = seasonFinances(control, { [from.id]: leagueTableOf(control, from.id) });
    const b = seasonFinances(promoted, { [from.id]: leagueTableOf(promoted, from.id) }, { ash: { to: to.id, dir: 'promoted' } });
    expect(grant).toBeGreaterThan(0);
    expect(b.ash.prize - a.ash.prize).toBe(grant);
    expect(promoted.clubs.ash.balance - control.clubs.ash.balance).toBe(grant);
    expect(promoted.ledger.income.prize - control.ledger.income.prize).toBe(grant);
  });
});
