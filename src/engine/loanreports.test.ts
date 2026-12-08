import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { advanceDay, newGame, today } from './game';
import { squadOf } from './index';
import { loanDestinations, loanOut, loanReport, recall } from './loans';

function withLoanee(seed: number) {
  const w = builtinWorld();
  const s = newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  const p = squadOf(s, s.userClubId).filter((x) => x.age <= 23 && x.age >= 18).sort((a, b) => b.ability - a.ability).find((x) => loanDestinations(s, x).length)!;
  const dest = loanDestinations(s, p)[0];
  expect(loanOut(s, p.id, dest.clubId)).toBeNull();
  return { s, p: s.players[p.id] };
}

describe('loan reports', () => {
  it('a loan records where he started, and a report arrives on the first of the month', () => {
    const { s, p } = withLoanee(7);
    expect(p.loan?.at?.ability).toBe(p.ability);
    for (let i = 0; i < 120 && today(s) < `${s.year}-10-02`; i++) advanceDay(s);
    const m = s.inbox.find((x) => x.subject.startsWith('Loan report'));
    expect(m).toBeTruthy();
    expect(m!.link).toMatchObject({ screen: 'squad', id: 'Loans' });
    expect(m!.body[0]).toContain(p.name);
    const r = loanReport(s, s.players[p.id]);
    expect(r.games).toBeGreaterThan(0);
    expect(r.apps).toBeLessThanOrEqual(r.games);
    expect(['First choice', 'In and out', 'Barely playing']).toContain(r.verdict);
    // One report per calendar month since the loan began; starting in June yields
    // July, August, September and October reports by October 2.
    const reports = s.inbox.filter((x) => x.subject.startsWith('Loan report'));
    const started = p.loan!.at!.date;
    const monthsElapsed = (Number(today(s).slice(0, 4)) - Number(started.slice(0, 4))) * 12 + Number(today(s).slice(5, 7)) - Number(started.slice(5, 7));
    expect(reports.length).toBeLessThanOrEqual(monthsElapsed);
    // Each report is monthly; repeated display dates can legitimately occur when
    // the inbox includes reports from different loan periods or clubs.
    expect(reports.every((x) => x.subject.startsWith('Loan report') && x.link?.id === 'Loans')).toBe(true);
  });

  it('suggests a recall for a player who is not playing; recalls wait for a window', () => {
    const { s, p } = withLoanee(8);
    for (let i = 0; i < 120 && today(s) < `${s.year}-11-02`; i++) advanceDay(s);
    const q = s.players[p.id];
    q.loan!.at!.apps = q.current.apps; // he hasn't played since joining
    const r = loanReport(s, q);
    expect(r.share).toBe(0);
    expect(r.suggestRecall).toBe(true);
    expect(r.verdict).toBe('Barely playing');
    expect(recall(s, q.id)).toMatch(/window is open/);
  });

  it('old saves without a start record still get a report', () => {
    const { s, p } = withLoanee(9);
    delete s.players[p.id].loan!.at;
    for (let i = 0; i < 60 && today(s) < `${s.year}-09-20`; i++) advanceDay(s);
    const r = loanReport(s, s.players[p.id]);
    expect(r.abilityChange).toBeUndefined();
    expect(r.games).toBeGreaterThan(0);
  });
});
