import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { relegationParachute, seasonFinances } from './finance';
import { leagueTableOf, roundsOf } from './competitions';

describe('relegation parachute payments', () => {
  it('covers one quarter of positive annual TV losses only', () => {
    expect(relegationParachute(30_000_000, 10_000_000)).toBe(5_000_000);
    expect(relegationParachute(10_000_000, 30_000_000)).toBe(0);
    expect(relegationParachute(10_000_000, 10_000_000)).toBe(0);
  });
  it('credits confirmed relegation to cash and the season prize ledger', () => {
    const options = { seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' as const };
    const control = newGame(options), relegated = newGame(options);
    const from = relegated.world.leagues.find(l => l.id === relegated.clubs.ash.league)!;
    const to = relegated.world.leagues.find(l => l.id !== from.id)!;
    const annual = from.tv * roundsOf(relegated, from.id);
    to.tv = Math.floor(annual / (2 * roundsOf(relegated, to.id)));
    const grant = relegationParachute(annual, to.tv * roundsOf(relegated, to.id));
    const a = seasonFinances(control, { [from.id]: leagueTableOf(control, from.id) });
    const b = seasonFinances(relegated, { [from.id]: leagueTableOf(relegated, from.id) }, { ash: { to: to.id, dir: 'relegated' } });
    expect(grant).toBeGreaterThan(0);
    expect(b.ash.prize - a.ash.prize).toBe(grant);
    expect(relegated.clubs.ash.balance - control.clubs.ash.balance).toBe(grant);
    expect(relegated.ledger.income.prize - control.ledger.income.prize).toBe(grant);
  });
});
