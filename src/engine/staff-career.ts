/** Stable staff personalities and voluntary, dated career commitments. No world RNG or automatic wage changes. */
import type {GameState} from './types';
import type {StaffMember} from './staff';
import {nextStaffCourse,staffQualification,type Qualification} from './staff-development';
import {dateOf} from './windows';

export type StaffPersonality='development'|'security'|'recognition';
export type CareerGoal={kind:'qualification';target:Qualification}|{kind:'security';target:string}|{kind:'recognition';target:number};
export type CareerCommitment={goal:CareerGoal;started:string;due:string};
export type CareerOutcome=CareerCommitment&{status:'fulfilled'|'missed';finished:string};
export interface StaffCareer {clubId:string;trust:number;active?:CareerCommitment;history:CareerOutcome[]}
const DAY=86400000;
const addDays=(date:string,n:number)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
function members(s:GameState){return [...Object.values(s.staff??{}).filter((m):m is StaffMember=>!!m),...(s.recruitmentScouts??[])];}
export const personalityLabel=(p:StaffPersonality)=>({development:'Development-minded',security:'Security-minded',recognition:'Recognition-driven'}[p]);
export function staffPersonality(m:StaffMember):StaffPersonality{
 let hash=2166136261;for(const ch of m.id+':career'){hash=Math.imul(hash^ch.charCodeAt(0),16777619);}
 return (['development','security','recognition'] as const)[(hash>>>0)%3];
}
/** A transparent qualification/ability-based reputation indicator; distinct from club trust. */
export const staffProfessionalReputation=(m:StaffMember)=>Math.min(100,Math.max(0,m.rating*4+staffQualification(m)*6));
export const staffCareerOf=(s:GameState,m:StaffMember)=>m.career?.clubId===s.userClubId?m.career:undefined;
export const staffCareerTrust=(s:GameState,m:StaffMember)=>staffCareerOf(s,m)?.trust??60;
/** Missed voluntary commitments may raise future renewal expectations by up to 5%, never current payroll. */
export const staffRenewalPremium=(m:StaffMember)=>Math.min(.05,Math.max(0,(50-(m.career?.trust??60))*.0025));
export function suggestedCareerGoal(s:GameState,m:StaffMember):CareerGoal|undefined{
 const date=dateOf(s),career=staffCareerOf(s,m);
 if(career?.active||!m.contract||m.contract.expires<=addDays(date,1)||career?.history[0]&&date<addDays(career.history[0].finished,30))return;
 const next=nextStaffCourse(m),remaining=(Date.parse(m.contract.expires)-Date.parse(date))/DAY;
 const qualification:CareerGoal|undefined=next&&remaining>next.days?{kind:'qualification',target:next.level}:undefined;
 const security:CareerGoal|undefined=remaining<500?{kind:'security',target:addDays(m.contract.expires,365)}:undefined;
 // A raise is made through the ordinary contract renewal flow, not an immediate wage edit.
 const recognition:CareerGoal|undefined=remaining<1000?{kind:'recognition',target:Math.ceil(m.wage*1.05)}:undefined;
 const p=staffPersonality(m);
 return p==='development'?qualification??security??recognition:p==='security'?security??qualification??recognition:recognition??qualification??security;
}
export function careerGoalDeadline(s:GameState,m:StaffMember,goal:CareerGoal):string{
 const normal=addDays(dateOf(s),goal.kind==='qualification'?180:90),last=m.contract?addDays(m.contract.expires,-1):normal;
 return normal<last?normal:last;
}
export function promiseStaffCareerGoal(s:GameState,id:string):string|null{
 const m=members(s).find(x=>x.id===id);if(!m)return 'That staff member is no longer employed.';
 const goal=suggestedCareerGoal(s,m);if(!goal)return 'No career commitment is currently available.';
 const date=dateOf(s),career:StaffCareer=staffCareerOf(s,m)??{clubId:s.userClubId,trust:60,history:[]};
 career.active={goal,started:date,due:careerGoalDeadline(s,m,goal)};
 m.career=career;return null;
}
/** Evaluate after courses and contract processing. Repeated daily checkpoints do not duplicate outcomes. */
export function progressStaffCareers(s:GameState,date=dateOf(s)){
 const events:Array<{member:StaffMember;outcome:CareerOutcome}>=[];
 for(const m of members(s)){
  const career=staffCareerOf(s,m),active=career?.active;if(!career||!active||date<active.started)continue;
  const g=active.goal,met=g.kind==='qualification'?staffQualification(m)>=g.target:g.kind==='security'?!!m.contract&&m.contract.expires>=g.target:m.wage>=g.target;
  if(!met&&date<active.due)continue;
  const outcome:CareerOutcome={...active,finished:date,status:met&&date<=active.due?'fulfilled':'missed'};
  career.trust=Math.max(0,Math.min(100,career.trust+(outcome.status==='fulfilled'?10:-15)));
  career.history=[outcome,...career.history].slice(0,8);delete career.active;events.push({member:m,outcome});
 }
 return events;
}
