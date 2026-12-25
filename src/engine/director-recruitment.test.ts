import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {hire,maxRatingFor,staffWageBill,ensureSpecialistMarket,dismissSpecialist} from './staff';
import {directorCandidates,directorOf,prepareDirectorDraft,buildDirectorDraft,submitDirectorDraft,setDirectorMandate,directorReviewDay,directorDraftBlock,discardDirectorDraft} from './director-recruitment';
import {setRecruitmentPriority,type RecruitmentPosition} from './recruitment-meetings';
import {recruitmentPosition} from './recruitment-analysis';
import {dateOf} from './windows';

function game(){
  const s=newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
  s.clubs.ash.balance=1e9;s.clubs.ash.transferBudget=1e9;s.clubs.ash.wageBudget=1e9;
  const candidate=s.staffPool!.find(m=>m.role==='directorOfFootball'&&m.rating<=maxRatingFor(s.clubs.ash.reputation))!;
  expect(hire(s,candidate.id)).toBeNull();
  const p=Object.values(s.players).find(p=>p.clubId!=='ash'&&s.clubs[p.clubId]?.league&&!p.loan&&!p.preContract&&p.age>=21&&p.age<=29)!;
  s.shortlist=[p.id];s.knowledge[p.id]=100;
  return {s,p};
}
describe('director recruitment',()=>{
  it('upgrades existing specialist markets without replacing old candidates or adding payroll',()=>{
    const s=newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
    s.staffPool=s.staffPool!.filter(x=>x.role!=='directorOfFootball'&&x.role!=='technicalDirector'&&x.role!=='recruitmentAnalyst');
    s.specialistMarket=s.specialistMarket!.replace(/:v4$/,'');
    const old=s.staffPool.map(x=>x.id),bill=staffWageBill(s),rng=s.rngState;
    migrate(s);
    expect(s.staffPool!.filter(x=>x.role!=='directorOfFootball'&&x.role!=='technicalDirector'&&x.role!=='recruitmentAnalyst').map(x=>x.id)).toEqual(old);
    expect(s.staffPool!.filter(x=>x.role==='directorOfFootball')).toHaveLength(3);
    expect(s.staffPool!.filter(x=>x.role==='technicalDirector')).toHaveLength(3);
    expect(s.staffPool!.filter(x=>x.role==='recruitmentAnalyst')).toHaveLength(3);
    expect(staffWageBill(s)).toBe(bill);expect(s.rngState).toBe(rng);
    const migrated=s.staffPool!.map(x=>x.id);
    ensureSpecialistMarket(s);expect(s.staffPool!.map(x=>x.id)).toEqual(migrated);
  });
  it('plans an opening offer without mutating negotiations, budget, player or RNG until explicitly submitted',()=>{
    const {s,p}=game(),club=s.clubs.ash,balance=club.balance,budget=club.transferBudget,from=p.clubId,rng=s.rngState;
    expect(directorCandidates(s).map(x=>x.id)).toContain(p.id);
    expect(prepareDirectorDraft(s,p.id)).toBeNull();
    const draft=directorOf(s)!.draft!;expect(draft.terms.upfront).toBe(100);
    expect(club.balance).toBe(balance);expect(club.transferBudget).toBe(budget);expect(p.clubId).toBe(from);
    expect(s.negotiations[p.id]).toBeUndefined();expect(s.rngState).toBe(rng);
    expect(submitDirectorDraft(s)).toBeNull();expect(directorOf(s)!.draft).toBeUndefined();
    expect(directorOf(s)!.lastResult?.playerId).toBe(p.id);expect(s.negotiations[p.id]?.lastResponse).toBeTruthy();
  });
  it('enforces current cash, knowledge and seller eligibility at preparation and submission',()=>{
    const {s,p}=game();s.knowledge[p.id]=59;expect(typeof buildDirectorDraft(s,p.id)).toBe('string');
    s.knowledge[p.id]=100;expect(prepareDirectorDraft(s,p.id)).toBeNull();const draft=directorOf(s)!.draft!;
    s.clubs.ash.transferBudget=0;expect(directorDraftBlock(s,draft)).toMatch(/limits/);expect(submitDirectorDraft(s)).not.toBeNull();
    expect(s.negotiations[p.id]).toBeUndefined();expect(directorOf(s)!.draft).toBeTruthy();
    s.clubs.ash.transferBudget=1e9;p.clubId='ash';expect(submitDirectorDraft(s)).not.toBeNull();
  });
  it('runs weekly only when delegated, avoids duplicate proposals, and cancels drafts when the director leaves',()=>{
    const {s,p}=game();expect(directorReviewDay(s)).toBeUndefined();
    expect(setDirectorMandate(s,{mode:'weekly',feeShare:50,wageShare:50})).toBeNull();
    const draft=directorReviewDay(s);expect(draft?.playerId).toBe(p.id);expect(directorReviewDay(s)).toBeUndefined();
    expect(s.negotiations[p.id]).toBeUndefined();discardDirectorDraft(s);expect(directorReviewDay(s)).toBeUndefined();
    expect(prepareDirectorDraft(s,p.id)).toBeNull();const director=s.staff!.directorOfFootball!;
    expect(dismissSpecialist(s,director.id)).toBeNull();expect(directorOf(s)!.draft).toBeUndefined();
    expect(directorReviewDay(s)).toBeUndefined();
  });
  it('rejects stale proposals without sending an offer',()=>{
    const {s,p}=game();expect(prepareDirectorDraft(s,p.id)).toBeNull();
    const date=Date.parse(dateOf(s));s.today=new Date(date+8*86400000).toISOString().slice(0,10);
    expect(submitDirectorDraft(s)).not.toBeNull();expect(s.negotiations[p.id]).toBeUndefined();
  });
  it('honors excluded positions in automatic proposals but allows an explicit manager request',()=>{
    const {s,p}=game();
    expect(setRecruitmentPriority(s,recruitmentPosition(p.pos) as RecruitmentPosition,'avoid')).toBeNull();
    expect(setDirectorMandate(s,{mode:'weekly',feeShare:50,wageShare:50})).toBeNull();
    expect(directorReviewDay(s)).toBeUndefined();expect(directorOf(s)?.draft).toBeUndefined();
    expect(prepareDirectorDraft(s,p.id)).toBeNull();expect(directorOf(s)?.draft?.playerId).toBe(p.id);
    expect(s.negotiations[p.id]).toBeUndefined();
  });
});
