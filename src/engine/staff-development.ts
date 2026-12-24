/** Optional club-funded staff qualification progression. No RNG, payroll changes or instant training gains. */
import {dateOf} from './windows';
import type {GameState} from './types';
import type {StaffMember,StaffRole} from './staff';

export type Qualification=0|1|2|3;
export type CourseDiscipline='coaching'|'recruitment'|'medical'|'leadership';
export type CourseStatus='active'|'completed'|'cancelled'|'staff-left';
export interface StaffCourse { id:string;memberId:string;memberName:string;discipline:CourseDiscipline;level:Qualification;started:string;due:string;cost:number;status:CourseStatus;ratingBefore:number;ratingAfter?:number;finished?:string }
export interface StaffDevelopment {clubId:string;seq:number;active:StaffCourse[];archive:StaffCourse[] }
const DAY=86400000;
const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
const addDays=(date:string,days:number)=>new Date(Date.parse(date)+days*DAY).toISOString().slice(0,10);
const LEVELS:Record<Qualification,string>={0:'Unqualified',1:'Foundation certificate',2:'Advanced certificate',3:'Elite diploma'};
const DISCIPLINES:Record<CourseDiscipline,string>={coaching:'Coaching qualification',recruitment:'Recruitment qualification',medical:'Medical and sports science qualification',leadership:'Football leadership qualification'};
export const qualificationLabel=(q:Qualification)=>LEVELS[q];
export const disciplineLabel=(d:CourseDiscipline)=>DISCIPLINES[d];
export function staffQualification(m:StaffMember):Qualification{
  return m.qualification??(m.rating>=16?3:m.rating>=12?2:m.rating>=8?1:0);
}
export function courseDiscipline(role:StaffRole):CourseDiscipline{
  return role==='scout'||role==='recruitmentAnalyst'?'recruitment':role==='physio'||role==='sportsScientist'?'medical':role==='directorOfFootball'||role==='technicalDirector'?'leadership':'coaching';
}
export function staffDevelopmentOf(s:GameState):StaffDevelopment|undefined{
  return s.staffDevelopment?.clubId===s.userClubId?s.staffDevelopment:undefined;
}
export const staffStudying=(s:GameState,id:string)=>!!staffDevelopmentOf(s)?.active.some(c=>c.memberId===id);
function members(s:GameState):StaffMember[]{return [...Object.values(s.staff??{}).filter((m):m is StaffMember=>!!m),...(s.recruitmentScouts??[])];}
export function nextStaffCourse(m:StaffMember){
  const current=staffQualification(m);if(current>=3||m.rating>=20)return undefined;
  const level=(current+1) as Qualification;
  return {level,discipline:courseDiscipline(m.role),days:[0,45,75,120][level],cost:[0,12000,30000,75000][level]};
}
export function staffCourseBlock(s:GameState,id:string,date=dateOf(s)):string|undefined{
  const m=members(s).find(m=>m.id===id);
  if(!m)return 'That staff member is no longer employed.';
  if(!validDate(date))return 'Choose a valid course start date.';
  if(staffStudying(s,id))return 'This staff member is already studying.';
  if((staffDevelopmentOf(s)?.active.length??0)>=2)return 'The club already has two staff members on courses.';
  const next=nextStaffCourse(m);if(!next)return 'This staff member has reached the highest qualification.';
  if(m.contract&&m.contract.expires<=addDays(date,next.days))return 'Renew the staff contract before enrolling in this course.';
  if(s.clubs[s.userClubId].balance<next.cost)return 'The club cannot afford this staff course.';
}
export function enrollStaffCourse(s:GameState,id:string,date=dateOf(s)):string|null{
  const err=staffCourseBlock(s,id,date);if(err)return err;
  const m=members(s).find(m=>m.id===id)!,next=nextStaffCourse(m)!;
  let desk=staffDevelopmentOf(s);if(!desk)desk=s.staffDevelopment={clubId:s.userClubId,seq:0,active:[],archive:[]};
  desk.active.push({id:'course'+(++desk.seq),memberId:m.id,memberName:m.name,discipline:next.discipline,level:next.level,started:date,due:addDays(date,next.days),cost:next.cost,status:'active',ratingBefore:m.rating});
  s.clubs[s.userClubId].balance-=next.cost;if(s.ledger)s.ledger.expenses.staff+=next.cost;
  return null;
}
function archiveCourse(s:GameState,course:StaffCourse,status:Exclude<CourseStatus,'active'>,date:string){
  const desk=staffDevelopmentOf(s);if(!desk||!desk.active.some(c=>c.id===course.id))return;
  course.status=status;course.finished=date;
  desk.active=desk.active.filter(c=>c.id!==course.id);desk.archive=[course,...desk.archive].slice(0,40);
}
export function cancelStaffCourse(s:GameState,id:string,date=dateOf(s)):string|null{
  const course=staffDevelopmentOf(s)?.active.find(c=>c.id===id);if(!course)return 'This staff course is no longer active.';
  archiveCourse(s,course,'cancelled',date);return null;
}
export function endStaffCourses(s:GameState,memberId:string,date=dateOf(s)){
  for(const course of [...(staffDevelopmentOf(s)?.active??[])])if(course.memberId===memberId)archiveCourse(s,course,'staff-left',date);
}
/** Completion advances one qualification and one rating point, preserving the signed wage. */
export function progressStaffCourses(s:GameState,date=dateOf(s)):StaffCourse[]{
  const desk=staffDevelopmentOf(s);if(!desk||!validDate(date))return [];
  const complete:StaffCourse[]=[];
  for(const course of [...desk.active]){
    const m=members(s).find(m=>m.id===course.memberId);
    if(!m||m.contract&&m.contract.expires<=date){archiveCourse(s,course,'staff-left',date);continue;}
    if(date<course.due)continue;
    m.qualification=Math.max(staffQualification(m),course.level) as Qualification;m.rating=Math.min(20,m.rating+1);
    course.ratingAfter=m.rating;archiveCourse(s,course,'completed',date);complete.push(course);
  }
  return complete;
}
