import { expect, it } from 'vitest';
import { dressingRoomInfluence, teammateAffinity, teammateBond, progressTeammateBonds, socialGroups, teammateConflict } from './dressing-room-influence';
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

it('weights familiar teammates and drops affinity when clubs change', () => {
  const a = { ...player('a','ok'), clubId:'club', nationality:'ENG', joined:2020 };
  const b = { ...player('b','low'), clubId:'club', nationality:'ENG', joined:2020 };
  const c = { ...player('c','high'), clubId:'club', nationality:'ESP', age:35, joined:2026 };
  expect(teammateAffinity(a,b,2026)).toBeCloseTo(1);
  expect(teammateAffinity(a,c,2026)).toBe(0);
  expect(teammateAffinity(a,{...b,clubId:'other'},2026)).toBe(0);
  expect(teammateAffinity(a,{...b,joined:2026},2026)).toBeCloseTo(0.65);
  expect(dressingRoomInfluence([a,b,c],2026).get('a')).toBeCloseTo(-0.04);
  expect(dressingRoomInfluence([a,b,c],2026).get('a')).toBeCloseTo(dressingRoomInfluence([c,b,a],2026).get('a')!);
});

it('develops symmetric bonds once per day and prunes departed teammates', () => {
  const a = { ...player('a','ok'), clubId:'club', nationality:'ENG', joined:2020 };
  const b = { ...player('b','ok'), clubId:'club', nationality:'ENG', joined:2020 };
  progressTeammateBonds([a,b],'2026-08-01',2026);
  const first=teammateBond(a,b);
  expect(first).toBeGreaterThan(0);
  expect(teammateBond(b,a)).toBe(first);
  progressTeammateBonds([a,b],'2026-08-01',2026);
  expect(teammateBond(a,b)).toBe(first);
  progressTeammateBonds([a,b],'2026-08-02',2026);
  expect(teammateBond(a,b)).toBeGreaterThan(first);
  b.clubId='other';
  expect(teammateBond(a,b)).toBe(0);
  progressTeammateBonds([a],'2026-08-03',2026);
  expect(a.teammateBonds?.scores).toEqual({});
});

it('forms deterministic core and secondary groups without chaining weak bonds', () => {
  const make = (id:string, scores:Record<string,number>, leadership=10): Player => ({...player(id,'ok',leadership),clubId:'club',teammateBonds:{clubId:'club',date:'2026-08-01',scores}});
  const a=make('a',{b:80,c:80},18), b=make('b',{a:80,c:80}), c=make('c',{a:80,b:80,d:80}), d=make('d',{c:80,e:80}), e=make('e',{d:80}), f=make('f',{});
  const squad=[a,b,c,d,e,f];
  expect(socialGroups(squad)).toEqual([{kind:'core',leaderId:'a',members:['a','b','c']},{kind:'secondary',leaderId:'d',members:['d','e']},{kind:'isolated',leaderId:'f',members:['f']}]);
  expect(socialGroups([...squad].reverse())).toEqual(socialGroups(squad));
  c.clubId='other';
  expect(socialGroups(squad).some(g=>g.members.includes('a') && g.members.includes('c'))).toBe(false);
});

it('models rivalry only for eligible competing teammates and weakens bonds', () => {
  const make = (id:string): Player => ({...player(id,'ok'),clubId:'club',ability:70,pos:'ST' as Player['pos'],hidden:{ambition:18,professionalism:10,injuryProneness:10,consistency:10,bigMatches:10},dailyDissatisfaction:{score:80,date:'2026-08-01'}});
  const a=make('a'), b=make('b');
  expect(teammateConflict(a,b)).toBeCloseTo(0.6);
  expect(teammateConflict(b,a)).toBe(teammateConflict(a,b));
  expect(teammateConflict(a,{...b,injuredFor:3})).toBe(0);
  expect(teammateConflict(a,{...b,clubId:'other'})).toBe(0);
  const baseline=dressingRoomInfluence([a,{...b,ability:90}],2026).get('a')!;
  expect(dressingRoomInfluence([a,b],2026).get('a')).toBeLessThan(baseline);
  a.teammateBonds={clubId:'club',date:'2026-08-01',scores:{b:20}};
  b.teammateBonds={clubId:'club',date:'2026-08-01',scores:{a:20}};
  a.age=20; b.age=35;
  progressTeammateBonds([a,b],'2026-08-02',2026);
  expect(teammateBond(a,b)).toBeLessThan(0.2);
});
