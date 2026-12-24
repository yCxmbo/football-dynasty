import {describe,it,expect} from 'vitest';
import {newGame,migrate,advanceDay} from './game';
import {hire,maxRatingFor,staffWageBill,dismissSpecialist} from './staff';
import {staffOfficeOf,staffAdvertFee,postStaffAdvert,progressStaffAdvert,prepareTechnicalDraft,approveTechnicalDraft,technicalReviewDay,setTechnicalMandate,technicalDraftBlock,discardTechnicalDraft,setTechnicalAuthority,technicalAuthorityOf,delegatedStaffBudget} from './staff-office';
import {dateOf} from './windows';

const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
const shift=(s:ReturnType<typeof game>,days:number)=>{s.today=new Date(Date.parse(dateOf(s))+days*86400000).toISOString().slice(0,10);};
function director(s:ReturnType<typeof game>){
  s.clubs.ash.balance=1e9;
  const m=s.staffPool!.find(m=>m.role==='technicalDirector'&&m.rating<=maxRatingFor(s.clubs.ash.reputation))!;
  expect(hire(s,m.id)).toBeNull();return s.staff!.technicalDirector!;
}
describe('staff office',()=>{
  it('adds technical director candidates to existing v2 markets without removing old candidates',()=>{
    const s=game();s.staffPool=s.staffPool!.filter(m=>m.role!=='technicalDirector'&&m.role!=='recruitmentAnalyst');s.specialistMarket=s.specialistMarket!.replace(/:v4$/,':v2');
    const old=s.staffPool.map(m=>m.id),wage=staffWageBill(s),rng=s.rngState;
    migrate(s);expect(s.staffPool!.filter(m=>m.role!=='technicalDirector'&&m.role!=='recruitmentAnalyst').map(m=>m.id)).toEqual(old);
    expect(s.staffPool!.filter(m=>m.role==='technicalDirector')).toHaveLength(3);
    expect(s.staffPool!.filter(m=>m.role==='recruitmentAnalyst')).toHaveLength(3);
    expect(staffWageBill(s)).toBe(wage);expect(s.rngState).toBe(rng);
  });
  it('charges once, delivers three reachable applicants after seven days and enforces cooldown',()=>{
    const s=game();s.clubs.ash.balance=1e9;const fee=staffAdvertFee(s),balance=s.clubs.ash.balance,expense=s.ledger.expenses.staff,rng=s.rngState;
    expect(postStaffAdvert(s,'coach')).toBeNull();expect(s.clubs.ash.balance).toBe(balance-fee);expect(s.ledger.expenses.staff).toBe(expense+fee);
    expect(postStaffAdvert(s,'fitness')).not.toBeNull();expect(progressStaffAdvert(s)).toBeUndefined();
    shift(s,6);expect(progressStaffAdvert(s)).toBeUndefined();shift(s,1);expect(progressStaffAdvert(s)?.count).toBe(3);
    const applicants=s.staffPool!.filter(m=>m.id.startsWith('advert:'));expect(applicants).toHaveLength(3);
    expect(applicants.every(m=>m.role==='coach'&&m.rating<=maxRatingFor(s.clubs.ash.reputation))).toBe(true);
    expect(progressStaffAdvert(s)).toBeUndefined();expect(postStaffAdvert(s,'coach')).not.toBeNull();
    expect(s.rngState).toBe(rng);shift(s,23);expect(postStaffAdvert(s,'coach')).toBeNull();
  });
  it('delivers adverts through daily progression',()=>{
    const s=game();s.clubs.ash.balance=1e9;expect(postStaffAdvert(s,'coach')).toBeNull();
    for(let i=0;i<8;i++)advanceDay(s);
    expect(s.inbox.some(m=>m.subject==='Staff advertisement applications received')).toBe(true);
    expect(s.staffPool!.filter(m=>m.id.startsWith('advert:'))).toHaveLength(3);
  });
  it('proposes vacancy hires without changing payroll until approval and revalidates budgets',()=>{
    const s=game();director(s);delete s.staff!.coach;s.staffPool=[{id:'candidate',name:'Coach',role:'coach',rating:5,wage:500,age:40,nationality:'ENG'}];
    const bill=staffWageBill(s);expect(prepareTechnicalDraft(s,'coach')).toBeNull();
    expect(staffWageBill(s)).toBe(bill);expect(s.staff!.coach).toBeUndefined();
    const balance=s.clubs.ash.balance;s.clubs.ash.balance=0;expect(approveTechnicalDraft(s)).not.toBeNull();expect(s.staff!.coach).toBeUndefined();
    s.clubs.ash.balance=balance;expect(approveTechnicalDraft(s)).toBeNull();expect(Object.values(s.staff??{}).find(m=>m?.role==='coach')?.id).toBe('candidate');
    expect(staffWageBill(s)).toBe(bill+500);
  });
  it('reviews expiring contracts weekly, never repeats the same week, and cancels when director leaves',()=>{
    const s=game(),td=director(s),coach=s.staff!.coach!;
    coach.contract!.expires=new Date(Date.parse(dateOf(s))+30*86400000).toISOString().slice(0,10);
    expect(technicalReviewDay(s)).toBeUndefined();expect(setTechnicalMandate(s,true,25)).toBeNull();
    const d=technicalReviewDay(s)!;expect(d.kind).toBe('renew');expect(d.memberId).toBe(coach.id);
    expect(technicalReviewDay(s)).toBeUndefined();discardTechnicalDraft(s);expect(technicalReviewDay(s)).toBeUndefined();
    expect(prepareTechnicalDraft(s,'coach')).toBeNull();const proposal=staffOfficeOf(s)!.draft!;
    shift(s,8);expect(technicalDraftBlock(s,proposal)).toMatch(/expired/);discardTechnicalDraft(s);
    expect(prepareTechnicalDraft(s,'coach')).toBeNull();expect(approveTechnicalDraft(s)).toBeNull();expect(staffOfficeOf(s)!.lastResult?.kind).toBe('renew');
    delete s.staff!.coach; s.staffPool=[{id:'new',name:'New',role:'coach',rating:5,wage:500,age:40,nationality:'ENG'}];
    expect(prepareTechnicalDraft(s,'coach')).toBeNull();expect(dismissSpecialist(s,td.id)).toBeNull();expect(staffOfficeOf(s)?.draft).toBeUndefined();
  });
  it('auto-renews only with explicit authority and records the signed action once',()=>{
    const s=game(),td=director(s),m=s.staff!.coach!;
    m.contract!.expires=new Date(Date.parse(dateOf(s))+30*86400000).toISOString().slice(0,10);
    expect(setTechnicalAuthority(s,'renewals')).toBeNull();
    const result=technicalReviewDay(s)!;expect(result.autoExecuted).toBe(true);expect(result.memberId).toBe(m.id);
    expect(staffOfficeOf(s)?.draft).toBeUndefined();expect(staffOfficeOf(s)?.delegatedHistory).toHaveLength(1);
    expect(technicalReviewDay(s)).toBeUndefined();expect(staffOfficeOf(s)?.delegatedHistory).toHaveLength(1);
    migrate(s);expect(technicalAuthorityOf(s)?.directorId).toBe(td.id);
    expect(dismissSpecialist(s,td.id)).toBeNull();expect(technicalAuthorityOf(s)).toBeUndefined();
  });
  it('keeps manual drafts pending and enforces rolling cap and payroll reserve',()=>{
    const s=game();director(s);
    delete s.staff!.coach;delete s.staff!.fitness;
    s.staffPool=[{id:'c',name:'Coach',role:'coach',rating:5,wage:500,age:40,nationality:'ENG'},{id:'f',name:'Fitness',role:'fitness',rating:5,wage:500,age:40,nationality:'ENG'}];
    expect(prepareTechnicalDraft(s,'coach')).toBeNull();expect(setTechnicalAuthority(s,'both')).toBeNull();
    expect(technicalReviewDay(s)).toBeUndefined();expect(s.staff!.coach).toBeUndefined();discardTechnicalDraft(s);
    staffOfficeOf(s)!.authority!.weeklyIncreaseLimit=500;
    expect(technicalReviewDay(s)?.autoExecuted).toBe(true);expect(delegatedStaffBudget(s).remaining).toBe(0);
    shift(s,7);const draft=technicalReviewDay(s)!;expect(draft.autoExecuted).toBeUndefined();expect(s.staff!.fitness).toBeUndefined();
    discardTechnicalDraft(s);shift(s,23);expect(delegatedStaffBudget(s).remaining).toBe(500);
    s.clubs.ash.balance=500*8;expect(technicalReviewDay(s)?.autoExecuted).toBeUndefined();expect(s.staff!.fitness).toBeUndefined();
  });
  it('delegates essential vacancies on daily progression and posts the signed action notification',()=>{
    const s=game();director(s);delete s.staff!.coach;
    s.staffPool=[{id:'new',name:'New coach',role:'coach',rating:5,wage:500,age:40,nationality:'ENG'}];
    expect(setTechnicalAuthority(s,'vacancies')).toBeNull();
    for(let i=0;i<3;i++)advanceDay(s);
    expect(Object.values(s.staff??{}).find(m=>m?.role==='coach')?.id).toBe('new');expect(s.inbox.some(m=>m.subject==='Technical director completed a staff action')).toBe(true);
  });
});
