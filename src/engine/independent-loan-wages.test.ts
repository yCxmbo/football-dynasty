import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { loanDestinations, loanOut, recall } from './loans';
import { squadOf, wageBillOf } from './index';
import { wageBill } from './transfers';

describe('independent loan wage offers', () => {
  it('validates contributions, books both wage obligations and restores parent payroll after recall', () => {
    const s=newGame({seed:31,userClubId:'ash',managerName:'T',currency:'EUR',experimentalIndependentRollover:true});
    s.today='2026-07-01';
    const kid=squadOf(s,'ash').filter(p=>p.squad==='U21').find(p=>loanDestinations(s,p).length)!;
    const dest=loanDestinations(s,kid)[0].clubId;
    const c=s.clubs[dest], parentBefore=wageBillOf(s,'ash'), borrowerBefore=wageBillOf(s,dest);
    c.wageBudget=0;
    expect(loanOut(s,kid.id,dest,60)).not.toBeNull();
    c.wageBudget=borrowerBefore+kid.wage+1;
    expect(loanOut(s,kid.id,dest,33)).not.toBeNull();
    expect(loanOut(s,kid.id,dest,60)).toBeNull();
    const share=Math.round(kid.wage*0.6);
    expect(wageBill(s,'ash')).toBe(parentBefore-share);
    expect(wageBillOf(s,dest)).toBe(borrowerBefore+share);
    expect(kid.loan?.borrowerWagePercent).toBe(60);
    expect(recall(s,kid.id)).toBeNull();
    expect(wageBillOf(s,'ash')).toBe(parentBefore);
    expect(wageBillOf(s,dest)).toBe(borrowerBefore);
  });
});
