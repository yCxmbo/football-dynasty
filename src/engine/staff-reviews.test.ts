import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {addSecondManager,swapTo} from './humans';
import {staffReviewPreview,staffReviewsOf,recordStaffReview,staffReviewDaysUntil} from './staff-reviews';
import {dateOf} from './windows';
import {useSuggestedCoachingPlan} from './coaching-plan';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('staff reviews',()=>{
 it('captures real workload and contract evidence, without side effects or repeated snapshots',()=>{
  const s=game(),m=s.staff!.coach!,balance=s.clubs.ash.balance,rng=s.rngState;
  useSuggestedCoachingPlan(s);const preview=staffReviewPreview(s);
  expect(preview.rows.find(r=>r.memberId===m.id)?.coaching).toBeDefined();
  expect(staffReviewsOf(s)).toBeUndefined();
  expect(recordStaffReview(s)).toBeNull();expect(staffReviewDaysUntil(s)).toBe(30);
  expect(recordStaffReview(s)).not.toBeNull();
  const snapshot=staffReviewsOf(s)!.history[0];m.rating++;
  expect(snapshot.rows.find(r=>r.memberId===m.id)?.rating).toBe(m.rating-1);
  expect(staffReviewPreview(s).rows.find(r=>r.memberId===m.id)?.ratingChange).toBe(1);
  expect(s.clubs.ash.balance).toBe(balance);expect(s.rngState).toBe(rng);
  migrate(s);expect(staffReviewsOf(s)?.history).toHaveLength(1);
 });
 it('isolates club and hot-seat contexts and counts only retained dated observations',()=>{
  const s=game(),scout=s.staff!.scout!,date=dateOf(s);
  s.playerObservations={seq:1,active:[],archive:[{id:'obs1',playerId:'p',scoutId:scout.id,scoutName:scout.name,started:date,target:1,status:'completed',observations:[{key:'match',fixtureId:'f',date,opponentId:'x',minutes:90,rating:7,goals:0,assists:0}]}]};
  expect(staffReviewPreview(s).rows.find(r=>r.memberId===scout.id)?.scouting).toEqual({active:0,completedReports:1,observedMatches:1});
  expect(recordStaffReview(s)).toBeNull();
  const club=Object.keys(s.clubs).find(id=>id!==s.userClubId)!;
  addSecondManager(s,club,'Other',{});swapTo(s,1);expect(staffReviewsOf(s)).toBeUndefined();
  swapTo(s,0);expect(staffReviewsOf(s)?.history).toHaveLength(1);
  s.userClubId=club;expect(staffReviewsOf(s)).toBeUndefined();
 });
});
