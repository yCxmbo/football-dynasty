import { describe, expect, it } from 'vitest';
import type { GameState, Player } from './types';
import { academySuccessors, successionNeeds } from './ai-succession';

const player = (id: string, attributes: Partial<Player> = {}) => ({
  id, clubId: 'a', age: 25, pos: 'CB', squad: 'First team', ability: 110,
  potential: 120, ...attributes,
} as Player);

function fixture() {
  const s = {
    experimentalIndependentRollover: true,
    clubs: { a: { country: 'eng', league: 'eng1' } },
    independentDomesticSeasons: { eng1: { year: 2026 } },
  } as unknown as GameState;
  const veteran = player('old', { age: 36, ability: 115, retirementPlan: {
    clubId: 'a', country: 'eng', season: 2026, announcedOn: '2027-01-03',
  } });
  return { s, veteran };
}

describe('AI succession planning', () => {
  it('projects only actual uncovered retirement positions', () => {
    const { s, veteran } = fixture();
    const replacement = player('new');
    expect(successionNeeds(s, [veteran, replacement], { CB: 2 })).toEqual([{ group: 'CB', vacancies: 1, ability: 115 }]);
    expect(successionNeeds(s, [veteran, replacement, player('cover')], { CB: 2 })).toEqual([]);
    expect(successionNeeds(s, [veteran], { CB: 0 })).toEqual([]);
  });
  it('ignores stale plans, obligations and legacy saves', () => {
    const { s, veteran } = fixture();
    veteran.preContract = 'b';
    expect(successionNeeds(s, [veteran], { CB: 2 })).toEqual([]);
    delete veteran.preContract;
    s.independentDomesticSeasons!.eng1.year++;
    expect(successionNeeds(s, [veteran], { CB: 2 })).toEqual([]);
    s.independentDomesticSeasons!.eng1.year--;
    s.experimentalIndependentRollover = false;
    expect(successionNeeds(s, [veteran], { CB: 2 })).toEqual([]);
  });
  it('identifies ready, high-upside academy players in the correct position', () => {
    const { s, veteran } = fixture();
    const need = successionNeeds(s, [veteran], { CB: 2 })[0];
    const ready = player('ready', { squad: 'U21', age: 19, ability: 105, potential: 135 });
    const stronger = player('stronger', { squad: 'U21', age: 20, ability: 112, potential: 140 });
    const weak = player('weak', { squad: 'U21', age: 19, ability: 70, potential: 150 });
    const wrong = player('wrong', { squad: 'U21', age: 19, pos: 'GK' });
    const tooYoung = player('young', { squad: 'U18', age: 16 });
    const committed = player('committed', { squad: 'U21', age: 19, preContract: 'b' });
    expect(academySuccessors([ready, stronger, weak, wrong, tooYoung, committed], need, 110)).toEqual([stronger, ready]);
  });
});
