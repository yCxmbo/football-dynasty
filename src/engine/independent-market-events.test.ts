import { describe, expect, it } from 'vitest';
import type { GameState } from './types';
import { independentMarketEvents } from './independent-market-events';

function state() {
  return {
    year: 2026, today: '2028-03-03', calendar: [], matchday: 1,
    world: { leagues: [{ id: 'bra1', country: 'bra' }, { id: 'bra2', country: 'bra' }, { id: 'eng1', country: 'eng' }] },
    independentDomesticSeasons: { bra1: { year: 2028 }, bra2: { year: 2028 } },
  } as unknown as GameState;
}

describe('independent AI market events', () => {
  it('selects a single primary market per country on its closing date', () => {
    const s = state();
    expect(independentMarketEvents(s)).toEqual([{ country: 'bra', key: 'independent-market:bra:2028-01-05', window: 'Summer', year: 2028 }]);
    s.today = '2028-03-02';
    expect(independentMarketEvents(s)).toEqual([]);
    s.today = '2028-03-04';
    expect(independentMarketEvents(s)).toEqual([]);
  });
  it('does not replay a claimed window when the shared year changes', () => {
    const s = state();
    const event = independentMarketEvents(s)[0];
    s.windowLog = { [event.key]: true };
    s.year++;
    expect(independentMarketEvents(s)).toEqual([]);
    s.today = '2028-09-02';
    expect(independentMarketEvents(s)[0]).toMatchObject({ country: 'bra', window: 'January', year: 2028 });
  });
  it('leaves shared career market events to the legacy path', () => {
    const s = state();
    delete s.independentDomesticSeasons;
    expect(independentMarketEvents(s)).toEqual([]);
  });
});
