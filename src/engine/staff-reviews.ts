/** Club-scoped, advisory staff review snapshots. Evidence is descriptive, not a causal performance score. */
import type {GameState} from './types';
import {employedStaff,staffDaysLeft,type StaffRole} from './staff';
import {coachingPlanOf,coachingWorkload} from './coaching-plan';
import {staffDevelopmentOf,staffQualification,staffStudying,type Qualification} from './staff-development';
import {observationDesk} from './player-observations';
import {dateOf} from './windows';

export interface StaffReviewRow {
 memberId:string; name:string; role:StaffRole; rating:number; ratingChange?:number; qualification:Qualification;
 wage:number; contractDays:number; studying:boolean; coursesCompleted:number;
 coaching?:{load:number;capacity:number;efficiency:number};
 scouting?:{active:number;observedMatches:number;completedReports:number};
}
export interface StaffReview {date:string; rows:StaffReviewRow[]}
export interface StaffReviews {clubId:string; history:StaffReview[]}
const DAY=86400000;
export const staffReviewsOf=(s:GameState)=>s.staffReviews?.clubId===s.userClubId?s.staffReviews:undefined;
export function staffReviewDaysUntil(s:GameState){
 const last=staffReviewsOf(s)?.history[0]?.date;
 return last?Math.max(0,30-Math.floor((Date.parse(dateOf(s))-Date.parse(last))/DAY)):0;
}
export function staffReviewPreview(s:GameState):StaffReview{
 const date=dateOf(s),since=new Date(Date.parse(date)-89*DAY).toISOString().slice(0,10);
 const inWindow=(d:string)=>d>=since&&d<=date;
 const previous=staffReviewsOf(s)?.history[0],work=coachingPlanOf(s)?coachingWorkload(s):[];
 const courses=staffDevelopmentOf(s)?.archive??[],desk=observationDesk(s);
 return {date,rows:employedStaff(s).map(m=>{
  const prior=previous?.rows.find(r=>r.memberId===m.id),w=work.find(x=>x.member.id===m.id);
  const row:StaffReviewRow={memberId:m.id,name:m.name,role:m.role,rating:m.rating,ratingChange:prior?m.rating-prior.rating:undefined,
   qualification:staffQualification(m),wage:m.wage,contractDays:staffDaysLeft(s,m),studying:staffStudying(s,m.id),
   coursesCompleted:courses.filter(c=>c.memberId===m.id&&c.status==='completed'&&c.finished&&inWindow(c.finished)).length};
  if(w)row.coaching={load:w.load,capacity:w.capacity,efficiency:Math.round(w.efficiency*100)};
  if(m.role==='scout'){
   const jobs=[...desk.active,...desk.archive].filter(j=>j.scoutId===m.id);
   row.scouting={active:desk.active.filter(j=>j.scoutId===m.id).length+(s.network?.assignments.filter(a=>a.scoutId===m.id).length??0),
    observedMatches:jobs.reduce((n,j)=>n+j.observations.filter(o=>inWindow(o.date)).length,0),
    completedReports:desk.archive.filter(j=>j.scoutId===m.id&&j.status==='completed'&&j.observations.some(o=>inWindow(o.date))&&inWindow(j.observations[j.observations.length-1].date)).length};
  }
  return row;
 })};
}
export function recordStaffReview(s:GameState):string|null{
 if(staffReviewDaysUntil(s)>0)return 'A staff review is available every 30 days.';
 const review=staffReviewPreview(s);
 if(!review.rows.length)return 'No employed staff to review.';
 const history=staffReviewsOf(s)?.history??[];
 s.staffReviews={clubId:s.userClubId,history:[review,...history].slice(0,12)};
 return null;
}
