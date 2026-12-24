import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {dateOf} from './windows';
import {addAssignment} from './network';
import {startObservation,recordFixtureObservations,observationSummary,observationDesk,recallObservation,availableObservationScouts,endScoutObservations} from './player-observations';
import type {Fixture} from './types';

function game(){
  const s=newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
  const p=Object.values(s.players).find(p=>p.clubId!=='ash'&&s.clubs[p.clubId]?.league&&!p.id.startsWith('nt-'))!;
  s.shortlist=[p.id];s.knowledge[p.id]=30;
  const scout=s.staff!.scout!;
  const fixture=(id:string,minutes=90,comp='league')=>({id,date:dateOf(s),homeId:p.clubId,awayId:'ash',comp,matchday:s.matchday,round:'Test',
    result:{ratings:{home:[{playerId:p.id,rating:7.2,minutes,goals:1,assists:0}],away:[]}}}) as unknown as Fixture;
  return {s,p,scout,fixture};
}
describe('individual match scouting',()=>{
  it('records real appearances, ignores friendlies and duplicates, and completes the requested sample',()=>{
    const {s,p,scout,fixture}=game();
    expect(startObservation(s,p.id,scout.id,3)).toBeNull();
    expect(startObservation(s,p.id,scout.id,3)).not.toBeNull();
    expect(recordFixtureObservations(s,fixture('friendly',90,'friendly'))).toEqual([]);
    expect(recordFixtureObservations(s,fixture('bench',0))).toEqual([]);
    expect(s.knowledge[p.id]).toBe(30);
    expect(recordFixtureObservations(s,fixture('one'))).toEqual([]);
    const knowledge=s.knowledge[p.id];expect(knowledge).toBeGreaterThan(30);
    recordFixtureObservations(s,fixture('one'));expect(s.knowledge[p.id]).toBe(knowledge);
    expect(observationDesk(s).active[0].observations).toHaveLength(1);
    recordFixtureObservations(s,fixture('two',70));
    const report=recordFixtureObservations(s,fixture('three',80))[0];
    expect(report.status).toBe('completed');expect(observationDesk(s).active).toHaveLength(0);
    expect(observationSummary(report)).toEqual({matches:3,minutes:240,averageRating:7.2,goals:3,assists:0});
    expect(observationDesk(s).archive).toHaveLength(1);
    migrate(s);expect(observationDesk(s).archive[0].observations).toHaveLength(3);
    expect(recordFixtureObservations(s,fixture('three'))).toEqual([]);
  });
  it('enforces availability, archives recalls and releases scouts on departure',()=>{
    const {s,p,scout,fixture}=game();
    const member={...scout,id:'other-scout'};s.recruitmentScouts=[member];
    expect(startObservation(s,p.id,member.id,5)).toBeNull();
    expect(availableObservationScouts(s).map(m=>m.id)).not.toContain(member.id);
    expect(addAssignment(s,{kind:'brief',scoutId:member.id},4)).not.toBeNull();
    recordFixtureObservations(s,fixture('one'));recallObservation(s,observationDesk(s).active[0].id);
    expect(observationDesk(s).archive[0].status).toBe('recalled');
    expect(observationDesk(s).archive[0].observations).toHaveLength(1);
    expect(startObservation(s,p.id,member.id,1)).toBeNull();
    expect(recordFixtureObservations(s,fixture('one'))).toEqual([]);
    endScoutObservations(s,member.id);expect(observationDesk(s).archive[0].status).toBe('staff-left');
    expect(availableObservationScouts(s).map(m=>m.id)).toContain(member.id);
  });
});
