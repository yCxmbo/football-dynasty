import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {COACHING_AREAS,coachingPlanOf,coachingWorkload,coachingAreaQuality,coachingDevelopmentFactor,coachingFitnessFactor,coachingRehearsalFactor,useSuggestedCoachingPlan,disableCoachingPlan,setCoachingAssignment} from './coaching-plan';
import {specialistDevelopmentFactors,trainingInjuryFactor,analystRehearsalFactor,staffWageBill} from './staff';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('coaching responsibilities',()=>{
  it('preserves automatic effects, recommends eligible staff and does not change payroll',()=>{
    const s=game(),baseline=specialistDevelopmentFactors(s),injury=trainingInjuryFactor(s),rehearsal=analystRehearsalFactor(s),bill=staffWageBill(s),balance=s.clubs.ash.balance,rng=s.rngState;
    expect(coachingPlanOf(s)).toBeUndefined();
    useSuggestedCoachingPlan(s);
    expect(Object.keys(coachingPlanOf(s)!.assignments)).toHaveLength(COACHING_AREAS.length);
    expect(coachingWorkload(s).reduce((n,w)=>n+w.load,0)).toBe(6);
    expect(specialistDevelopmentFactors(s).CM).toBe(coachingDevelopmentFactor(s,'midfield'));
    expect(trainingInjuryFactor(s)).toBeCloseTo(injury*coachingFitnessFactor(s));
    expect(analystRehearsalFactor(s)).toBe(coachingRehearsalFactor(s));
    expect(staffWageBill(s)).toBe(bill);expect(s.clubs.ash.balance).toBe(balance);expect(s.rngState).toBe(rng);
    const plan=structuredClone(s.coachingPlan);migrate(s);expect(s.coachingPlan).toEqual(plan);
    disableCoachingPlan(s);expect(specialistDevelopmentFactors(s)).toEqual(baseline);
    expect(trainingInjuryFactor(s)).toBe(injury);expect(analystRehearsalFactor(s)).toBe(rehearsal);
  });
  it('overloading a coach reduces the quality of all assigned areas, and vacancies confer no bonus',()=>{
    const s=game(),coach=s.staff!.coach!;
    useSuggestedCoachingPlan(s);
    for(const area of COACHING_AREAS)expect(setCoachingAssignment(s,area.id,'')).toBeNull();
    expect(setCoachingAssignment(s,'midfield',coach.id)).toBeNull();const quality=coachingAreaQuality(s,'midfield');
    expect(quality).toBe(coach.rating);
    for(const a of ['attack','defence','goalkeeping'] as const)expect(setCoachingAssignment(s,a,coach.id)).toBeNull();
    const work=coachingWorkload(s).find(w=>w.member.id===coach.id)!;
    expect(work.load).toBe(4);expect(work.capacity).toBe(2);expect(work.efficiency).toBe(.5);
    expect(coachingAreaQuality(s,'midfield')).toBeCloseTo(quality*.5);
    const before=JSON.stringify(s.coachingPlan);expect(setCoachingAssignment(s,'attack',s.staff!.scout!.id)).not.toBeNull();expect(JSON.stringify(s.coachingPlan)).toBe(before);
    delete s.staff!.coach;expect(coachingAreaQuality(s,'midfield')).toBe(0);
    expect(specialistDevelopmentFactors(s).CM).toBe(1);
  });
});
