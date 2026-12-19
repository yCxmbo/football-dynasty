import { expect,it } from 'vitest';
import { planTestimonial,scheduleTestimonial,cancelConflictingTestimonials,settleTestimonial } from './testimonials';
import type { GameState,RetiredPlayerArchive,Fixture } from './types';

function sample() {
 const p={playerId:'retired',name:'Legend',clubId:'home',tributeClubIds:['home'],independentCareer:[{clubId:'home'},{clubId:'former'}]} as unknown as RetiredPlayerArchive;
 const clubs={home:{id:'home',name:'Home',country:'x',league:'h',reputation:70},former:{id:'former',name:'Former',country:'y',league:'a',reputation:65},
   local:{id:'local',name:'Local',country:'x',league:'h',reputation:69}};
 const players=Object.fromEntries(Object.keys(clubs).flatMap(id=>Array.from({length:11},(_,i)=>[id+i,{id:id+i,clubId:id,squad:'First team'}])));
 const calendar=[
  {index:1,week:1,day:'Sat',date:'2027-06-05',entries:[{comp:'h',round:'Matchday 1'}]},
  {index:2,week:2,day:'Sat',date:'2027-06-12',entries:[{comp:'cup',round:'Final'}]},
  {index:3,week:2,day:'Wed',date:'2027-06-16',entries:[{comp:'other',round:'Matchday 1'}]},
  {index:4,week:3,day:'Wed',date:'2027-06-23',entries:[{comp:'other',round:'Matchday 2'}]}
 ];
 const s={experimentalIndependentRollover:true,userClubId:'home',today:'2027-06-05',matchday:1,calendar,clubs,players,
  comps:{friendly:{kind:'friendly'},h:{kind:'league'},a:{kind:'league'},other:{kind:'league'},cup:{kind:'cup'}},
  independentDomesticSeasons:{h:{year:2027},a:{year:2027}},fixtures:[],nextId:1,inbox:[],retiredPlayerArchive:{retired:p}} as unknown as GameState;
 return {s,p};
}

it('arranges an actual friendly in a safe existing slot, preferring a former club, without reindexing or resurrecting the player',()=>{
 const {s,p}=sample();
 expect(planTestimonial(s,p)).toEqual({slotIndex:3,date:'2027-06-16',opponentId:'former'});
 expect(scheduleTestimonial(s,p.playerId)).toBe(true);
 expect(s.calendar.length).toBe(4);
 expect(s.matchday).toBe(1);
 expect(s.fixtures[0].testimonialFor).toBe(p.playerId);
 expect(s.fixtures[0].matchday).toBe(3);
 expect(s.fixtures[0].comp).toBe('friendly');
 expect(s.players[p.playerId]).toBeUndefined();
 expect(scheduleTestimonial(s,p.playerId)).toBe(false);
 expect(s.inbox.length).toBe(1);
});
it('skips unsafe dates including effective TV dates and never arranges in a live match',()=>{
 const {s,p}=sample();
 s.fixtures.push({id:'busy',comp:'h',round:'Round',matchday:2,date:'2027-06-12',homeId:'home',awayId:'local',tv:{shift:2}} as unknown as Fixture);
 expect(planTestimonial(s,p)?.date).toBe('2027-06-23');
 s.pendingLive={busy:{}} as unknown as GameState['pendingLive'];
 expect(planTestimonial(s,p)).toBeUndefined();
});
it('gives competitive fixtures priority, preserves the original slot and allows a fresh booking',()=>{
 const {s,p}=sample();
 scheduleTestimonial(s,p.playerId);
 const original=p.testimonial!.fixtureId;
 s.fixtures.push({id:'competitive',comp:'h',round:'League',matchday:3,date:'2027-06-16',homeId:'home',awayId:'local'} as Fixture);
 expect(cancelConflictingTestimonials(s)).toBe(1);
 expect(p.testimonial?.status).toBe('cancelled');
 expect(s.fixtures.some(f=>f.id===original)).toBe(false);
 expect(s.fixtures.some(f=>f.id==='competitive')).toBe(true);
 expect(s.calendar[2].entries).toEqual([{comp:'other',round:'Matchday 1'}]);
 expect(scheduleTestimonial(s,p.playerId)).toBe(true);
 expect(p.testimonial?.date).toBe('2027-06-23');
});
it('retains the played score once through save/load and prevents duplicate booking',()=>{
 const {s,p}=sample();
 scheduleTestimonial(s,p.playerId);
 const f=s.fixtures[0];
 f.result={score:[2,1]} as Fixture['result'];
 expect(settleTestimonial(s,f)?.playerId).toBe(p.playerId);
 expect(p.testimonial?.score).toEqual([2,1]);
 expect(settleTestimonial(s,f)).toBeUndefined();
 const loaded=JSON.parse(JSON.stringify(s)) as GameState;
 expect(loaded.retiredPlayerArchive?.[p.playerId].testimonial?.status).toBe('played');
 expect(scheduleTestimonial(loaded,p.playerId)).toBe(false);
});
it('rejects standard careers, non-tribute clubs and when no eligible slot exists',()=>{
 const {s,p}=sample();
 s.experimentalIndependentRollover=false;
 expect(scheduleTestimonial(s,p.playerId)).toBe(false);
 s.experimentalIndependentRollover=true;p.tributeClubIds=[];
 expect(scheduleTestimonial(s,p.playerId)).toBe(false);
 p.independentCareer[0].apps=100;
 expect(planTestimonial(s,p)?.date).toBe('2027-06-16');
 p.tributeClubIds=['home'];s.calendar=s.calendar.slice(0,2);
 expect(scheduleTestimonial(s,p.playerId)).toBe(false);
});
