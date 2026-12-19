import { expect, it } from 'vitest';
import { recordIndependentPlayerStats, settleIndependentPlayerStats } from './independent-player-stats';
import { celebrateCareerMilestones, recordedCareerTotals } from './career-milestones';
import { playerTrust } from './player-trust';
import type { GameState, Fixture, Player, IndependentPlayerSeasonStats } from './types';

const archived = (apps:number,goals:number,assists:number,cleanSheets=0,potm=0):IndependentPlayerSeasonStats =>
  ({country:'eng',year:2025,clubId:'old',club:'Old',apps,goals,assists,ratingSum:apps*7,cleanSheets,potm});
function sample() {
  const p = {id:'p',clubId:'home',pos:'ST',squad:'First team',independentCareer:[archived(49,24,24,0,9)],
    current:{apps:400,goals:300,assists:100},dailyDissatisfaction:{score:20,date:'2026-08-01'}} as unknown as Player;
  const s = {experimentalIndependentRollover:true,userClubId:'home',players:{p},
    clubs:{home:{name:'Home',country:'eng',league:'l'},away:{name:'Away',country:'eng',league:'l'}},
    independentDomesticSeasons:{l:{year:2026}}} as unknown as GameState;
  const f = {id:'one',homeId:'home',awayId:'away',comp:'l',date:'2026-08-01',tv:{shift:1},
    result:{score:[2,0],ratings:{home:[{playerId:p.id,goals:1,assists:1,rating:8,minutes:90}],away:[]}}} as unknown as Fixture;
  return {s,p,f};
}

it('crosses real career thresholds once across archived and active club buckets',()=>{
  const {s,p,f}=sample();
  const events=recordIndependentPlayerStats(s,f);
  expect(events.map(e=>[e.metric,e.target,e.date])).toEqual([['apps',50,'2026-08-02'],['goals',25,'2026-08-02'],['assists',25,'2026-08-02'],['potm',10,'2026-08-02']]);
  expect(recordedCareerTotals(p)).toEqual({apps:50,goals:25,assists:25,cleanSheets:0,potm:10});
  expect(celebrateCareerMilestones(s,p,events)).toBe(true);
  expect(playerTrust(s,p.id)).toBe(52);
  expect(p.dailyDissatisfaction?.score).toBe(17);
  expect(celebrateCareerMilestones(s,p,events)).toBe(false);
  expect(recordIndependentPlayerStats(s,{...f,id:'two',date:'2026-08-08'})).toHaveLength(0);
  const loaded=JSON.parse(JSON.stringify(s)) as GameState;
  expect(loaded.players.p.careerMilestones).toHaveLength(4);
  expect(celebrateCareerMilestones(loaded,loaded.players.p,events)).toBe(false);
});

it('preserves career totals and milestone identities through settlement and transfer',()=>{
  const {s,p,f}=sample();
  recordIndependentPlayerStats(s,f);
  const totals=recordedCareerTotals(p);
  settleIndependentPlayerStats(s,'eng',2026);
  settleIndependentPlayerStats(s,'eng',2026);
  expect(recordedCareerTotals(p)).toEqual(totals);
  p.clubId='away';
  expect(recordIndependentPlayerStats(s,{...f,id:'new',homeId:'away',awayId:'home'})).toHaveLength(0);
  expect(p.careerMilestones).toHaveLength(4);
  expect(recordedCareerTotals(p).apps).toBe(51);
});
it('records goalkeeper milestones only after a competitive eligible clean sheet',()=>{
  const {s,p,f}=sample();
  p.pos='GK'; p.independentCareer=[archived(10,0,0,24)];
  f.result!.ratings.home[0].goals=0;
  f.result!.ratings.home[0].assists=0;
  expect(recordIndependentPlayerStats(s,{...f,comp:'friendly'})).toHaveLength(0);
  f.result!.ratings.home[0].minutes=0;
  expect(recordIndependentPlayerStats(s,f)).toHaveLength(0);
  expect(recordedCareerTotals(p).apps).toBe(10);
  f.result!.ratings.home[0].minutes=59;
  expect(recordIndependentPlayerStats(s,f)).toHaveLength(0);
  f.result!.ratings.home[0].minutes=90;
  const events=recordIndependentPlayerStats(s,{...f,id:'second'});
  expect(events.map(e=>[e.metric,e.target])).toEqual([['cleanSheets',25]]);
});
it('does not backdate achievements or reward a different club or standard career',()=>{
  const {s,p,f}=sample();
  p.independentCareer=[archived(101,26,27,0,11)];
  expect(recordIndependentPlayerStats(s,f)).toHaveLength(0);
  const fresh=sample();
  fresh.s.experimentalIndependentRollover=false;
  expect(recordIndependentPlayerStats(fresh.s,fresh.f)).toHaveLength(0);
  expect(fresh.p.careerMilestones).toBeUndefined();
  fresh.s.experimentalIndependentRollover=true;
  const next=sample();
  const achieved=recordIndependentPlayerStats(next.s,next.f);
  next.s.userClubId='away';
  expect(celebrateCareerMilestones(next.s,next.p,achieved)).toBe(false);
});
