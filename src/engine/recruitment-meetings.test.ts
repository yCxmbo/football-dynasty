import {describe,it,expect} from 'vitest';
import {newGame,migrate,advanceDay} from './game';
import {addSecondManager,swapTo} from './humans';
import {setRecruitmentMeetingSchedule,recordRecruitmentMeeting,progressRecruitmentMeeting,recruitmentMeetingPlanOf,setRecruitmentPriority,recruitmentPriority,prioritizeDirectorTargets} from './recruitment-meetings';
import {dateOf} from './windows';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
const shift=(s:ReturnType<typeof game>,days:number)=>{s.today=new Date(Date.parse(dateOf(s))+days*86400000).toISOString().slice(0,10);};
describe('scheduled recruitment meetings',()=>{
 it('records a dated snapshot once, resumes recurring meetings, and preserves the agreed priorities and horizon',()=>{
  const s=game(),balance=s.clubs.ash.balance,rng=s.rngState;
  expect(recruitmentMeetingPlanOf(s)).toBeUndefined();
  expect(setRecruitmentMeetingSchedule(s,7,2)).toBeNull();expect(setRecruitmentPriority(s,'CB','high')).toBeNull();
  expect(progressRecruitmentMeeting(s)).toBeUndefined();shift(s,7);
  const first=progressRecruitmentMeeting(s)!;expect(first.horizon).toBe(2);expect(first.priorities.CB).toBe('high');expect(first.lines.reduce((n,l)=>n+l.target,0)).toBe(22);
  expect(progressRecruitmentMeeting(s)).toBeUndefined();expect(recordRecruitmentMeeting(s)).toBeUndefined();
  expect(setRecruitmentPriority(s,'CB','avoid')).toBeNull();expect(first.priorities.CB).toBe('high');
  expect(setRecruitmentMeetingSchedule(s,7,1)).toBeNull();shift(s,7);expect(progressRecruitmentMeeting(s)?.horizon).toBe(1);
  expect(recruitmentMeetingPlanOf(s)?.history).toHaveLength(2);expect(s.clubs.ash.balance).toBe(balance);expect(s.rngState).toBe(rng);
  migrate(s);expect(recruitmentMeetingPlanOf(s)?.history).toHaveLength(2);
  expect(setRecruitmentMeetingSchedule(s,0,1)).toBeNull();shift(s,30);expect(progressRecruitmentMeeting(s)).toBeUndefined();
 });
 it('orders saved priorities using the grouped primary position, without changing the candidates',()=>{
  const s=game();const template=Object.values(s.players).find(p=>p.clubId!=='ash')!;
  s.players.first={...template,id:'first',pos:'CB'};
  s.players.second={...template,id:'second',pos:'LWB'};
  s.players.third={...template,id:'third',pos:'ST'};
  s.players.fourth={...template,id:'fourth',pos:'CB'};
  const ids=['first','second','third','fourth'];
  expect(prioritizeDirectorTargets(s,ids)).toEqual(ids);
  expect(setRecruitmentPriority(s,'CB','high')).toBeNull();expect(setRecruitmentPriority(s,'LB','avoid')).toBeNull();
  expect(recruitmentPriority(s,'LWB')).toBe('avoid');
  expect(prioritizeDirectorTargets(s,ids)).toEqual(['first','fourth','third']);expect(ids).toEqual(['first','second','third','fourth']);
  expect(setRecruitmentPriority(s,'CB','normal')).toBeNull();expect(recruitmentPriority(s,'CB')).toBe('normal');
 });
 it('bounds meeting history and isolates hot-seat managers',()=>{
  const s=game();
  for(let i=0;i<14;i++){recordRecruitmentMeeting(s);shift(s,1);}
  expect(recruitmentMeetingPlanOf(s)?.history).toHaveLength(12);
  const club=Object.keys(s.clubs).find(id=>id!==s.userClubId)!;
  addSecondManager(s,club,'Other',{});swapTo(s,1);expect(recruitmentMeetingPlanOf(s)).toBeUndefined();
  swapTo(s,0);expect(recruitmentMeetingPlanOf(s)?.history).toHaveLength(12);
 });
 it('delivers scheduled meeting messages during daily simulation',()=>{
  const s=game();expect(setRecruitmentMeetingSchedule(s,7,1)).toBeNull();
  for(let i=0;i<8;i++)advanceDay(s);
  expect(recruitmentMeetingPlanOf(s)?.history).toHaveLength(1);
  expect(s.inbox.some(m=>m.subject==='Scheduled recruitment meeting completed')).toBe(true);
 });
});
