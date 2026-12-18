import { expect, it } from 'vitest';
import { dressingRoomInfluence } from './dressing-room-influence';
import { dailyMoralePressure } from './daily-morale';
import type { Player } from './types';
function player(id: string, morale: Player['morale'], leadership = 10): Player {
  return { id, morale, age: 27, injuredFor: 0, attributes: { Leadership: leadership } } as unknown as Player;
}
it('weights influential leaders more heavily and excludes self', () => {
  const leader = player('a','low',18), happy = player('b','high'), neutral = player('c','ok');
  const result = dressingRoomInfluence([leader,happy,neutral]);
  expect(result.get('c')).toBeCloseTo(-0.06);
  expect(result.get('a')).toBeCloseTo(0.06);
  expect(dressingRoomInfluence([neutral,happy,leader])).toEqual(result);
  expect(dressingRoomInfluence([leader]).get('a')).toBe(0);
});
it('allows serious concerns to influence otherwise neutral teammates', () => {
  const a = player('a','ok'), b = player('b','ok');
  a.dailyDissatisfaction = { score:100, date:'2026-08-01' };
  const influence = dressingRoomInfluence([a,b]).get('b')!;
  expect(influence).toBeCloseTo(-0.06);
  const ctx = { games:0, form:0, expectedShare:0.6, atmosphere:50, support:0 };
  expect(dailyMoralePressure(b,'2026-08-02',{...ctx,teammateInfluence:influence})).toBeLessThan(dailyMoralePressure(b,'2026-08-02',ctx));
});
