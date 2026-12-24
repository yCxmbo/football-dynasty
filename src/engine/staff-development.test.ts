import {describe,it,expect} from 'vitest';
import {newGame,migrate,advanceDay} from './game';
import {dateOf} from './windows';
import {staffWageBill} from './staff';
import {staffQualification,nextStaffCourse,staffCourseBlock,enrollStaffCourse,staffDevelopmentOf,staffStudying,cancelStaffCourse,progressStaffCourses,endStaffCourses} from './staff-development';
import {useSuggestedCoachingPlan,coachingWorkload} from './coaching-plan';

const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('staff development',()=>{
  it('funds one qualification course and improves rating exactly once without repricing the signed wage',()=>{
    const s=game(),m=s.staff!.coach!;m.rating=10;m.qualification=1;s.clubs.ash.balance=1e8;
    const baseline=staffWageBill(s),balance=s.clubs.ash.balance,expense=s.ledger.expenses.staff,rng=s.rngState;
    const next=nextStaffCourse(m)!;expect(next.level).toBe(2);expect(next.days).toBe(75);
    useSuggestedCoachingPlan(s);const efficiency=coachingWorkload(s).find(w=>w.member.id===m.id)!.efficiency;
    expect(enrollStaffCourse(s,m.id)).toBeNull();
    const job=staffDevelopmentOf(s)!.active[0];expect(s.clubs.ash.balance).toBe(balance-next.cost);expect(s.ledger.expenses.staff).toBe(expense+next.cost);
    expect(enrollStaffCourse(s,m.id)).not.toBeNull();expect(staffStudying(s,m.id)).toBe(true);
    expect(coachingWorkload(s).find(w=>w.member.id===m.id)!.efficiency).toBeCloseTo(efficiency*.85);
    expect(progressStaffCourses(s,dateOf(s))).toEqual([]);expect(m.rating).toBe(10);
    const done=progressStaffCourses(s,job.due);expect(done).toHaveLength(1);
    expect(m.rating).toBe(11);expect(staffQualification(m)).toBe(2);expect(staffWageBill(s)).toBe(baseline);expect(s.rngState).toBe(rng);
    expect(progressStaffCourses(s,job.due)).toEqual([]);expect(m.rating).toBe(11);
    expect(coachingWorkload(s).find(w=>w.member.id===m.id)!.efficiency).toBeCloseTo(efficiency);
    migrate(s);expect(staffDevelopmentOf(s)?.archive[0].status).toBe('completed');expect(s.staff!.coach!.qualification).toBe(2);
  });
  it('rejects insufficient funds and short contracts and preserves cancelled or departed history',()=>{
    const s=game(),m=s.staff!.coach!,a=s.staff!.assistant!,b=s.staff!.fitness!;
    for(const x of [m,a,b]){x.rating=8;x.qualification=0;}
    s.clubs.ash.balance=0;expect(staffCourseBlock(s,m.id)).toMatch(/cannot afford/);expect(enrollStaffCourse(s,m.id)).not.toBeNull();expect(staffDevelopmentOf(s)).toBeUndefined();
    s.clubs.ash.balance=1e8;const end=m.contract!.expires;m.contract!.expires=dateOf(s);expect(enrollStaffCourse(s,m.id)).toMatch(/Renew/);m.contract!.expires=end;
    expect(enrollStaffCourse(s,m.id)).toBeNull();expect(enrollStaffCourse(s,a.id)).toBeNull();expect(enrollStaffCourse(s,b.id)).toMatch(/two/);
    const cost=s.clubs.ash.balance,active=staffDevelopmentOf(s)!.active;expect(cancelStaffCourse(s,active[0].id)).toBeNull();expect(s.clubs.ash.balance).toBe(cost);
    endStaffCourses(s,a.id);expect(staffDevelopmentOf(s)!.active).toHaveLength(0);expect(staffDevelopmentOf(s)!.archive.map(c=>c.status)).toEqual(['staff-left','cancelled']);
    m.qualification=3;expect(nextStaffCourse(m)).toBeUndefined();expect(enrollStaffCourse(s,m.id)).toMatch(/highest/);
  });
  it('completes through daily career progression and sends an inbox notification',()=>{
    const s=game(),m=s.staff!.coach!;m.rating=8;m.qualification=0;s.clubs.ash.balance=1e8;
    expect(enrollStaffCourse(s,m.id)).toBeNull();
    staffDevelopmentOf(s)!.active[0].due=dateOf(s);
    for(let i=0;i<3;i++)advanceDay(s);
    expect(s.staff!.coach!.qualification).toBe(1);
    expect(s.inbox.some(m=>m.subject==='Staff qualification completed')).toBe(true);
  });
});
