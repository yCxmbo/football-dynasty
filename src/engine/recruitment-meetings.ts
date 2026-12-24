/** Manager-owned recruitment plans and dated advisory meeting records. No offers or spending. */
import type {GameState} from './types';
import {projectSquad,type PlanningHorizon,type PlanningLine} from './recruitment-planning';
import {recruitmentPosition} from './recruitment-analysis';
import {dateOf} from './windows';

export const RECRUITMENT_POSITIONS=['GK','LB','CB','RB','DM','CM','AM','LW','RW','ST'] as const;
export type RecruitmentPosition=typeof RECRUITMENT_POSITIONS[number];
export type RecruitmentPriority='normal'|'high'|'avoid';
export type MeetingInterval=0|7|30;
export interface RecruitmentMeetingRecord {date:string;year:number;horizon:PlanningHorizon;lines:PlanningLine[];departures:number;attendees:string[];priorities:Partial<Record<RecruitmentPosition,Exclude<RecruitmentPriority,'normal'>>>}
export interface RecruitmentMeetingPlan {clubId:string;interval:MeetingInterval;horizon:PlanningHorizon;nextDate?:string;priorities:RecruitmentMeetingRecord['priorities'];history:RecruitmentMeetingRecord[]}
const DAY=86400000;
const addDays=(date:string,n:number)=>new Date(Date.parse(date)+n*DAY).toISOString().slice(0,10);
export const recruitmentMeetingPlanOf=(s:GameState)=>s.recruitmentMeetingPlan?.clubId===s.userClubId?s.recruitmentMeetingPlan:undefined;
function planOf(s:GameState):RecruitmentMeetingPlan{return recruitmentMeetingPlanOf(s)??(s.recruitmentMeetingPlan={clubId:s.userClubId,interval:0,horizon:1,priorities:{},history:[]});}
export function setRecruitmentMeetingSchedule(s:GameState,interval:MeetingInterval,horizon:PlanningHorizon):string|null{
 if(![0,7,30].includes(interval)||![0,1,2].includes(horizon))return 'Choose valid recruitment meeting settings.';
 const p=planOf(s);if(interval!==p.interval||interval&&!p.nextDate)p.nextDate=interval?addDays(dateOf(s),interval):undefined;
 p.interval=interval;p.horizon=horizon;return null;
}
export function setRecruitmentPriority(s:GameState,position:RecruitmentPosition,priority:RecruitmentPriority):string|null{
 if(!RECRUITMENT_POSITIONS.includes(position)||!['normal','high','avoid'].includes(priority))return 'Choose a valid recruitment priority.';
 const p=planOf(s);if(priority==='normal')delete p.priorities[position];else p.priorities[position]=priority;return null;
}
export function recruitmentPriority(s:GameState,position:string):RecruitmentPriority{
 return recruitmentMeetingPlanOf(s)?.priorities[recruitmentPosition(position) as RecruitmentPosition]??'normal';
}
/** Preserve existing analyst/director ordering within a priority tier; never touch explicit manager-selected drafts. */
export function prioritizeDirectorTargets(s:GameState,ids:readonly string[]):string[]{
 return ids.filter(id=>!!s.players[id]&&recruitmentPriority(s,s.players[id].pos)!=='avoid')
  .sort((a,b)=>Number(recruitmentPriority(s,s.players[b].pos)==='high')-Number(recruitmentPriority(s,s.players[a].pos)==='high'));
}
export function recordRecruitmentMeeting(s:GameState):RecruitmentMeetingRecord|undefined{
 const date=dateOf(s),p=planOf(s);
 if(p.history[0]?.date===date)return;
 const projection=projectSquad(s,p.horizon);
 const meeting:RecruitmentMeetingRecord={date,year:projection.year,horizon:p.horizon,lines:projection.lines.map(l=>({...l})),departures:projection.departures.length,
  attendees:[s.staff?.scout,s.staff?.directorOfFootball,s.staff?.recruitmentAnalyst].flatMap(m=>m?[m.name]:[]),priorities:{...p.priorities}};
 p.history=[meeting,...p.history].slice(0,12);
 if(p.interval)p.nextDate=addDays(date,p.interval);
 return meeting;
}
export function progressRecruitmentMeeting(s:GameState):RecruitmentMeetingRecord|undefined{
 const p=recruitmentMeetingPlanOf(s);
 if(!p?.interval||!p.nextDate||dateOf(s)<p.nextDate)return;
 return recordRecruitmentMeeting(s);
}
