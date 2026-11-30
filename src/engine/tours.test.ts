import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { abroadFactor, arrangeFriendly, fadeFansAbroad, sharpness, tourOf } from './friendlies';
import { newGame, playMatchday } from './game';

const game = () => {
  const w = builtinWorld();
  return newGame({ seed: 161, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
};

describe('summer tours', () => {
  it('five regions on offer; one tour a summer', () => {
    const s = game();
    const tours = (s.friendlyOffers ?? []).filter((o) => o.kind === 'tour');
    expect(tours.length).toBe(5);
    const usa = tours.find((o) => o.region === 'USA')!;
    expect(arrangeFriendly(s, usa.clubId)).toBeNull();
    expect((s.friendlyOffers ?? []).some((o) => o.kind === 'tour')).toBe(false);
  });

  it('a long-haul tour wins fans and money abroad, but tires the players and costs a little early sharpness', () => {
    const s = game();
    const usa = s.friendlyOffers!.find((o) => o.region === 'USA')!;
    arrangeFriendly(s, usa.clubId);
    const before = sharpness(s, 1);
    playMatchday(s); // the tour game
    expect(s.fansAbroad?.USA).toBeGreaterThan(0);
    expect(abroadFactor(s)).toBeGreaterThan(1);
    expect(s.tourLag).toBe(s.year);
    expect(sharpness(s, 1)).toBeLessThan(before + 0.011);
    expect(sharpness(s, 3)).toBeGreaterThan(sharpness(s, 1));
    expect(s.inbox.some((m) => m.body.some((b) => b.startsWith('Fans in USA: +')))).toBe(true);
  });

  it('Europe is short-haul: no tiredness, smaller fee; fans abroad fade each season', () => {
    const s = game();
    const eu = s.friendlyOffers!.find((o) => o.region === 'Europe')!, usa = s.friendlyOffers!.find((o) => o.region === 'USA')!;
    expect(eu.fee).toBeLessThan(usa.fee);
    expect(tourOf('Europe')!.long).toBe(false);
    arrangeFriendly(s, eu.clubId);
    playMatchday(s);
    expect(s.tourLag).toBeUndefined();
    const n = s.fansAbroad!.Europe;
    fadeFansAbroad(s);
    expect(s.fansAbroad!.Europe).toBe(n - 5);
  });
});
