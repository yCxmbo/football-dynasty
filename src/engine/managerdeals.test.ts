import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { addManager, newGame } from './game';
import { swapTo } from './humans';
import { answer } from './media';
import { offerToManager } from './managerdeals';

const game = () => {
  const w = builtinWorld();
  const eng = w.clubs.filter((c) => c.league === 'eng1');
  const s = newGame({ seed: 61, userClubId: eng[0].id, managerName: 'Ann', currency: 'EUR', world: w, source: 'builtin' });
  addManager(s, eng[5].id, 'Ben');
  s.today = s.calendar[0].date; // pre-season: windows open
  return { s, a: eng[0].id, b: eng[5].id };
};
const theirPlayer = (s: ReturnType<typeof game>['s'], club: string) => Object.values(s.players).filter((p) => p.clubId === club && p.squad === 'First team').sort((x, y) => x.value - y.value)[3];
const dealQuestion = (s: ReturnType<typeof game>['s']) => s.inbox.find((m) => m.choice?.kind === 'deal' && m.choice.answered === undefined)!;

describe('deals between managers', () => {
  it('an offer reaches the other manager; accepting moves the player and the money both ways', () => {
    const { s, a, b } = game();
    const p = theirPlayer(s, b);
    const fee = Math.round(p.value);
    const aBal = s.clubs[a].balance, bBal = s.clubs[b].balance;
    expect(offerToManager(s, p.id, 'transfer', fee)).toBeNull();
    expect(dealQuestion(s)).toBeUndefined(); // not in your own inbox
    swapTo(s, 1);
    const q = dealQuestion(s);
    expect(q.subject).toContain(p.name);
    answer(s, q.id, 0);
    expect(s.players[p.id].clubId).toBe(a);
    expect(s.clubs[b].balance).toBe(bBal + fee);
    expect(s.clubs[a].balance).toBeLessThan(aBal);
    expect(s.ledger.income.sales).toBe(fee); // Ben's books
    swapTo(s, 0);
    expect(s.inbox.some((m) => m.subject.startsWith('Deal done'))).toBe(true);
  });

  it('reject, or ask for more: the buyer can pay the higher price or walk away', () => {
    const { s, a, b } = game();
    const p = theirPlayer(s, b), q2 = Object.values(s.players).filter((x) => x.clubId === b && x.squad === 'First team')[6];
    offerToManager(s, p.id, 'transfer', 1_000_000);
    offerToManager(s, q2.id, 'transfer', 2_000_000);
    swapTo(s, 1);
    const [first, second] = s.inbox.filter((m) => m.choice?.kind === 'deal');
    answer(s, second.id, 1); // reject the first offer made
    answer(s, first.id, 2); // ask 25% more for the second
    swapTo(s, 0);
    expect(s.inbox.some((m) => m.subject.includes('rejects your offer'))).toBe(true);
    const counter = dealQuestion(s);
    expect(counter.choice!.options[0]).toBe('Pay 2.5M');
    answer(s, counter.id, 0);
    expect(s.players[q2.id].clubId).toBe(a);
    expect(s.players[p.id].clubId).toBe(b);
  });

  it('a loan, and the rules: only the other manager’s players, only while your window is open', () => {
    const { s, a, b } = game();
    const p = theirPlayer(s, b);
    const mine = Object.values(s.players).find((x) => x.clubId === a)!;
    expect(offerToManager(s, mine.id, 'transfer', 1)).toMatch(/not the other manager/);
    offerToManager(s, p.id, 'loan', 500_000);
    swapTo(s, 1); answer(s, dealQuestion(s).id, 0); swapTo(s, 0);
    expect(s.players[p.id].clubId).toBe(a);
    expect(s.players[p.id].loan?.from).toBe(b);
    const other = Object.values(s.players).find((x) => x.clubId === b && !x.loan)!;
    s.today = s.calendar[Math.floor(s.calendar.length / 3)].date; // mid-autumn: closed
    expect(offerToManager(s, other.id, 'transfer', 1_000_000)).toMatch(/window/);
  });
});
