import { expect, it } from 'vitest';
import { chooseRetirementPath, retirementClubHistory } from './retirement-pathways';
import { legendCandidates } from './legends';
import type { GameState, Player, RetiredPlayerArchive, IndependentPlayerSeasonStats } from './types';

const row=(clubId:string,apps:number):IndependentPlayerSeasonStats=>({clubId,club:clubId,country:'eng',year:2026,apps,goals:10,assists:20,ratingSum:apps*7,cleanSheets:0,potm:4});
function sample(leader=13,apps=150) {
  const p={id:'p',name:'Player',nationality:'ENG',age:36,clubId:'new',ability:100,attributes:{Leadership:leader,Decisions:15,Teamwork:15},current:{apps:999},career:[{apps:900}]} as unknown as Player;
  const a={playerId:p.id,name:p.name,nationality:p.nationality,age:p.age,clubId:p.clubId,retiredOn:'2027-06-01',
    independentCareer:[row('old',apps),row('new',10)]} as unknown as RetiredPlayerArchive;
  return {p,a};
}
it('chooses a staff pathway for the best qualifying former club, never legacy totals',()=>{
  const {p,a}=sample();
  const plan=chooseRetirementPath(p,a);
  expect(plan?.kind).toBe('staff');
  expect(plan?.clubId).toBe('old');
  expect(plan?.kind==='staff' && plan.availableOn).toBe('2028-05-31');
  expect(retirementClubHistory(a.independentCareer)[0].apps).toBe(150);
  const young=sample(18,40);
  expect(chooseRetirementPath(young.p,young.a)).toBeUndefined();
});
it('prioritizes a management path for an experienced high-leadership player',()=>{
  const {p,a}=sample(18,260);
  const plan=chooseRetirementPath(p,a);
  expect(plan?.kind).toBe('manager');
  expect(plan?.clubId).toBe('old');
  expect(plan?.kind==='manager' && plan.rating>=6).toBe(true);
});
it('offers a staff candidate only to the selected club after the waiting period',()=>{
  const {p,a}=sample();
  const plan=chooseRetirementPath(p,a);
  if(plan?.kind!=='staff')throw Error('Expected staff plan');
  a.postCareer=plan;
  const s={experimentalIndependentRollover:true,userClubId:'old',today:'2028-05-30',retiredPlayerArchive:{p:a},staff:{}} as unknown as GameState;
  expect(legendCandidates(s,n=>n*100)).toEqual([]);
  s.today='2028-05-31';
  const candidate=legendCandidates(s,n=>n*100)[0];
  expect(candidate.formerPlayerId).toBe(p.id);
  expect(candidate.age).toBe(37);
  s.staff={coach:candidate};
  expect(legendCandidates(s,n=>n*100)).toEqual([]);
  s.staff={};s.userClubId='new';
  expect(legendCandidates(s,n=>n*100)).toEqual([]);
});
