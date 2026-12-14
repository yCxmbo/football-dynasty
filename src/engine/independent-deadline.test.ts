import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { closingWindow, startDeadline, finishDeadline } from './deadline';
import { independentMarketEvents } from './independent-market-events';

function setup() {
  const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
  const us = s.clubs[s.userClubId];
  s.independentDomesticSeasons = { [us.league!]: { year: 2028 } };
  s.today = '2028-09-01';
  return { s, us };
}

describe('independent deadline market', () => {
  it('claims the same market event when interactive deadline starts first', () => {
    const { s, us } = setup();
    const event = independentMarketEvents(s).find(e => e.country === us.country)!;
    expect(closingWindow(s)?.to).toBe(s.today);
    expect(event).toBeDefined();
    expect(startDeadline(s)?.marketAlreadySettled).toBe(false);
    expect(s.windowLog?.[event.key]).toBe(true);
    expect(independentMarketEvents(s).some(e => e.country === us.country)).toBe(false);
  });
  it('does not run the domestic market again after automatic settlement', () => {
    const { s, us } = setup();
    const event = independentMarketEvents(s).find(e => e.country === us.country)!;
    (s.windowLog ??= {})[event.key] = true;
    expect(startDeadline(s)?.marketAlreadySettled).toBe(true);
    finishDeadline(s);
    expect(s.deadline?.done).toBe(true);
    expect(s.deadline?.ticker.filter(t => t.kind === 'deal' && !t.abroad)).toEqual([]);
  });
});
