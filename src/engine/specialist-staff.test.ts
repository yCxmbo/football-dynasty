import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {SPECIALISTS,ensureSpecialistMarket,staffWageBill,hire,dismissSpecialist,specialistSkills,specialistDevelopmentFactors,analystRehearsalFactor,scienceInjuryFactor,maxRatingFor,progressStaffContracts,type SpecialistRole} from './staff';
import {dateOf} from './windows';
const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
function sign(s:ReturnType<typeof game>,role:SpecialistRole){
  const m=s.staffPool!.find(m=>m.role===role&&m.rating<=maxRatingFor(s.clubs.ash.reputation))!;
  expect(hire(s,m.id)).toBeNull();
  return s.staff![role]!;
}
describe('specialist staff',()=>{
  it('offers all roles without automatically increasing payroll, regenerates only once per market year, preserves RNG and IDs',()=>{
    const s=game(),bill=staffWageBill(s),rng=s.rngState,id=s.nextId;
    expect(SPECIALISTS.every(r=>!s.staff?.[r.role])).toBe(true);
    for(const r of SPECIALISTS)expect(s.staffPool!.filter(m=>m.role===r.role)).toHaveLength(3);
    const pool=s.staffPool!.map(m=>m.id);
    ensureSpecialistMarket(s);expect(s.staffPool!.map(m=>m.id)).toEqual(pool);
    ensureSpecialistMarket(s,'2032-07-01');
    expect(s.staffPool!.filter(m=>m.id.startsWith('specialist:ash:2032:'))).toHaveLength(SPECIALISTS.length*3);
    expect(staffWageBill(s)).toBe(bill);expect(s.rngState).toBe(rng);expect(s.nextId).toBe(id);
  });
  it('migrates older saves without hiring optional staff or changing core salaries',()=>{
    const s=game(),bill=staffWageBill(s);
    delete s.specialistMarket;s.staffPool=s.staffPool!.filter(m=>!SPECIALISTS.some(r=>r.role===m.role));
    migrate(s);
    expect(SPECIALISTS.every(r=>s.staffPool!.some(m=>m.role===r.role)&&!s.staff?.[r.role])).toBe(true);
    expect(staffWageBill(s)).toBe(bill);
  });
  it('uses distinct position-specific development factors and skill profiles',()=>{
    const s=game();s.clubs.ash.balance=1e9;
    const base=specialistDevelopmentFactors(s);expect(Object.values(base).every(v=>v===1)).toBe(true);
    const attack=sign(s,'attackingCoach');let factors=specialistDevelopmentFactors(s);
    expect(factors.ST).toBeGreaterThan(1);expect(factors.LW).toBe(factors.ST);expect(factors.GK).toBe(1);expect(factors.CB).toBe(1);
    sign(s,'defensiveCoach');sign(s,'goalkeepingCoach');factors=specialistDevelopmentFactors(s);
    expect(factors.CB).toBeGreaterThan(1);expect(factors.DM).toBe(factors.CB);expect(factors.GK).toBeGreaterThan(1);expect(factors.CM??1).toBe(1);
    expect(Object.values(factors).every(v=>v<=1.1)).toBe(true);
    expect(specialistSkills(attack)).toEqual(specialistSkills({...attack}));
    expect(specialistSkills(attack).every(v=>v.rating>=1&&v.rating<=20)).toBe(true);
  });
  it('improves analysis and injury prevention, applies wages, and removes benefits after dismissal or expiry',()=>{
    const s=game();s.clubs.ash.balance=1e9;const bill=staffWageBill(s);
    const analyst=sign(s,'performanceAnalyst'),scientist=sign(s,'sportsScientist');
    expect(analystRehearsalFactor(s)).toBeGreaterThan(1);expect(analystRehearsalFactor(s)).toBeLessThanOrEqual(1.2);
    expect(scienceInjuryFactor(s)).toBeLessThan(1);expect(scienceInjuryFactor(s)).toBeGreaterThanOrEqual(0.9);
    expect(staffWageBill(s)).toBe(bill+analyst.wage+scientist.wage);
    const balance=s.clubs.ash.balance;expect(dismissSpecialist(s,analyst.id)).toBeNull();
    expect(s.clubs.ash.balance).toBe(balance-analyst.wage*8);expect(analystRehearsalFactor(s)).toBe(1);
    scientist.contract!.expires=dateOf(s);progressStaffContracts(s);
    expect(scienceInjuryFactor(s)).toBe(1);expect(staffWageBill(s)).toBe(bill);
  });
});
