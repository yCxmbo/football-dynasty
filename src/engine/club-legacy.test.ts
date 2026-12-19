import { expect, it } from 'vitest';
import { clubLegacyEntries, clubLegacyStats } from './club-legacy';
import type { GameState, Player, IndependentPlayerSeasonStats, RetiredPlayerArchive } from './types';

const row = (clubId:string,year:number,apps:number,goals=0,assists=0,potm=0,cleanSheets=0):IndependentPlayerSeasonStats =>
  ({clubId,club:'Same name',country:'eng',year,apps,goals,assists,potm,cleanSheets,ratingSum:apps*7});

it('uses stable club IDs and actual independent buckets rather than names or legacy totals',()=>{
  const p = {id:'p',name:'Player',pos:'ST',clubId:'other',independentCareer:[row('a',2025,100,20,15),row('other',2026,150,60)],
    independentStats:{current:row('a',2026,20,5,3)},career:[{club:'Same name',apps:1000,goals:1000}],current:{apps:999,goals:999}} as unknown as Player;
  const s = {experimentalIndependentRollover:true,clubs:{a:{name:'Renamed'},other:{name:'Same name'}},players:{p}} as unknown as GameState;
  const entry=clubLegacyEntries(s,'a')[0];
  expect(entry.apps).toBe(120);
  expect(entry.goals).toBe(25);
  expect(entry.assists).toBe(18);
  expect(entry.seasons).toBe(2);
  expect(entry.status).toBe('former');
  expect(entry.firstYear).toBe(2025);
  expect(entry.lastYear).toBe(2026);
  expect(clubLegacyEntries(s,'other')[0].apps).toBe(150);
});

it('ranks retired players with active players and deduplicates stable IDs without merging names',()=>{
  const p={id:'a',name:'Same',pos:'ST',clubId:'club',independentCareer:[row('club',2026,110,20)]} as unknown as Player;
  const retired={playerId:'r',name:'Same',position:'GK',independentCareer:[row('club',2025,300,0,0,10,100)]} as unknown as RetiredPlayerArchive;
  const duplicate={...retired,playerId:'a'};
  const s={experimentalIndependentRollover:true,clubs:{club:{}},players:{a:p},retiredPlayerArchive:{r:retired,a:duplicate}} as unknown as GameState;
  const entries=clubLegacyEntries(s,'club');
  expect(entries.map(e=>[e.playerId,e.status])).toEqual([['r','retired'],['a','active']]);
  expect(entries[0].tier).toBe('club-legend');
  expect(entries[0].cleanSheets).toBe(100);
  expect(clubLegacyEntries(JSON.parse(JSON.stringify(s)) as GameState,'club')).toEqual(entries);
});
it('caps legacy scores and requires service before elite recognition',()=>{
  const legend=clubLegacyStats([row('a',2025,1000,500,500,500)],'a')!;
  expect(legend.score).toBeLessThanOrEqual(100);
  expect(legend.tier).toBe('club-legend');
  const newcomer=clubLegacyStats([row('a',2025,10,50,50,10)],'a')!;
  expect(newcomer.tier).toBe('contributor');
  expect(clubLegacyStats([row('other',2025,500)],'a')).toBeUndefined();
});
it('leaves traditional careers and missing clubs unchanged',()=>{
  const s={clubs:{a:{}},players:{}} as unknown as GameState;
  expect(clubLegacyEntries(s,'a')).toEqual([]);
  s.experimentalIndependentRollover=true;
  expect(clubLegacyEntries(s,'missing')).toEqual([]);
});
