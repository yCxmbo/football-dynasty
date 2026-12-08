import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { loanDestinations, loanInVerdict, loanOut } from './loans';
import { aiBids, newBid, respondToBid } from './transfers';
import { preContracts, triggerClauses } from './contracts';
import { createRng } from './rng';

function game() {
  const s = newGame({ seed: 21, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
  s.world = { ...s.world, rivalries: Object.keys(s.clubs).filter(id => id !== 'ash').map(id => ({ a: 'ash', b: id, name: 'Test rivalry' })) };
  return s;
}
describe('alternative rival transfer routes', () => {
  it('blocks incoming and outgoing loans', () => {
    const s = game(), p = squadOf(s, 'ash')[0], other = squadOf(s, 'bla')[0];
    p.age = 20;
    expect(loanDestinations(s, p)).toEqual([]);
    expect(loanOut(s, p.id, 'bla')).not.toBeNull();
    expect(loanInVerdict(s, other).ok).toBe(false);
    expect(p.clubId).toBe('ash');
    expect(other.clubId).toBe('bla');
  });
  it('withdraws existing rival bids without moving players or money', () => {
    const s = game(), p = squadOf(s, 'ash')[0];
    const bid = newBid(s, p, 'bla', 100_000);
    const balance = s.clubs.ash.balance;
    respondToBid(s, bid.id, true);
    expect(bid.status).toBe('expired');
    expect(p.clubId).toBe('ash');
    expect(s.clubs.ash.balance).toBe(balance);
  });
  it('removes stale rival rumours and creates no rival bids', () => {
    const s = game(), p = squadOf(s, 'ash')[0];
    s.rumours = [{ playerId: p.id, name: p.name, fromId: 'ash', toId: 'bla', window: 'Summer', heat: 3 }];
    aiBids(s, 21);
    expect(s.rumours).toEqual([]);
    expect(s.bids).toEqual([]);
  });
  it('excludes rival suitors from release clauses and new pre-contracts', () => {
    const s = game();
    const players = squadOf(s, 'ash').filter(p => p.squad === 'First team');
    for (const p of players) { p.age = 25; p.contractEnd = s.year; p.releaseClause = 100_000; p.morale = 'low'; }
    for (let i = 0; i < 10; i++) {
      expect(triggerClauses(s, createRng(i))).toBeUndefined();
      preContracts(s, createRng(i));
    }
    expect(players.every(p => p.clubId === 'ash' && !p.preContract)).toBe(true);
  });
});
