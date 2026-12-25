import {describe,it,expect} from 'vitest';
import {newGame,migrate,advanceDay} from './game';
import {dateOf} from './windows';
import {medicalPlansOf,medicalPlanFor,medicalTrainingFactor,startMedicalPlan,progressMedicalPlans,cancelMedicalPlan} from './medical-plans';
import {dailyTrainingLoad} from './daily-training';
import {projectedTrainingFatigue} from './training-load';
import {recordInjury,returnDate,rushBack} from './medical';
import {addSecondManager,swapTo} from './humans';
import {enableAIStaffMarket} from './ai-staff-market';
import {rehabilitationQuality} from './rehabilitation-quality';
const game=(experimentalIndependentRollover=true)=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR',experimentalIndependentRollover});
const shift=(s:ReturnType<typeof game>,n:number)=>{s.today=new Date(Date.parse(dateOf(s))+n*86400000).toISOString().slice(0,10);};
describe('medical workload plans',()=>{
 it('reduces daily and weekly training stress without changing the training settings or injury dates',()=>{
  const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.squad==='First team')!;
  p.injuredFor=0;p.trainingFatigue=50;p.condition=80;
  const settings=JSON.stringify(s.training),before=projectedTrainingFatigue(s.training,p),daily=dailyTrainingLoad(s.training,p,'Tue',false,false);
  expect(startMedicalPlan(s,p.id,'rest')).toBeNull();expect(startMedicalPlan(s,p.id,'rest')).not.toBeNull();
  expect(medicalTrainingFactor(s,p)).toBe(.5);expect(projectedTrainingFatigue(s.training,p,medicalTrainingFactor(s,p))).toBeLessThan(before);
  expect(dailyTrainingLoad(s.training,p,'Tue',false,false,medicalTrainingFactor(s,p))).toBeLessThan(daily);
  expect(JSON.stringify(s.training)).toBe(settings);shift(s,7);expect(progressMedicalPlans(s)).toHaveLength(1);expect(progressMedicalPlans(s)).toHaveLength(0);
  expect(medicalTrainingFactor(s,p)).toBe(1);expect(medicalPlansOf(s)?.history[0].status).toBe('completed');
 });
 it('waits for injury clearance, restarts the ramp after reinjury and never shortens a deadline',()=>{
  const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.squad==='First team')!;
  p.injuredFor=4;recordInjury(s,p,'match');const due=returnDate(s,p);
  expect(startMedicalPlan(s,p.id,'return')).toBeNull();expect(returnDate(s,p)).toBe(due);expect(medicalPlanFor(s,p)?.until).toBeUndefined();
  shift(s,2);p.injuredFor=0;progressMedicalPlans(s);expect(medicalPlanFor(s,p)?.clearedOn).toBe(dateOf(s));expect(medicalTrainingFactor(s,p)).toBe(.65);
  shift(s,3);p.injuredFor=2;progressMedicalPlans(s);expect(medicalPlanFor(s,p)?.until).toBeUndefined();
  p.injuredFor=0;progressMedicalPlans(s);shift(s,7);expect(progressMedicalPlans(s)).toHaveLength(1);expect(medicalTrainingFactor(s,p)).toBe(1);
 });
 it('isolates plans by manager and rejects rushing or enrolling a rival player',()=>{
  const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.squad==='First team')!,rival=Object.values(s.players).find(p=>p.clubId!=='ash'&&p.squad==='First team')!;
  p.injuredFor=0;rival.injuredFor=4;
  expect(startMedicalPlan(s,rival.id,'return')).not.toBeNull();rushBack(s,rival.id);expect(rival.injuredFor).toBe(4);
  expect(startMedicalPlan(s,p.id,'rest')).toBeNull();migrate(s);expect(medicalPlanFor(s,p)).toBeDefined();
  const club=Object.keys(s.clubs).find(id=>id!==s.userClubId)!;
  addSecondManager(s,club,'Other',{});swapTo(s,1);expect(medicalPlansOf(s)).toBeUndefined();expect(medicalTrainingFactor(s,p)).toBe(.5);
  swapTo(s,0);cancelMedicalPlan(s,p.id);expect(medicalPlansOf(s)?.history[0].status).toBe('cancelled');
 });
 it('uses an actual AI physio for new independent-career injury estimates when the market is enabled',()=>{
  const s=game();enableAIStaffMarket(s);const id=Object.keys(s.aiStaffMarket!.clubs).find(id=>s.aiStaffMarket!.clubs[id].members.some(m=>m.role==='physio'))!;
  const m=s.aiStaffMarket!.clubs[id].members.find(m=>m.role==='physio')!;m.rating=20;expect(rehabilitationQuality(s,id).physio).toBe(20);
  m.rating=2;expect(rehabilitationQuality(s,id).physio).toBe(2);
 });
 it('finishes a preventive plan through daily progression and sends an inbox message',()=>{
  const s=game(),p=Object.values(s.players).find(p=>p.clubId==='ash'&&p.squad==='First team')!;p.injuredFor=0;
  expect(startMedicalPlan(s,p.id,'rest')).toBeNull();for(let i=0;i<8;i++)advanceDay(s);
  expect(medicalPlansOf(s)?.history.some(h=>h.status==='completed')).toBe(true);
  expect(s.inbox.some(m=>m.subject==='Medical workload plan completed')).toBe(true);
 });
});
