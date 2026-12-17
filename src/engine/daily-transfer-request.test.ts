import { describe, expect, it } from 'vitest';
import { dailyTransferRequest } from './media';
import type { GameState, Player } from './types';
describe('daily transfer requests', () => {
  it('creates one actionable request for the owning manager', () => {
    const p = { id: 'p', name: 'Player', clubId: 'a', squad: 'First team', dailyDissatisfaction: { score: 90, date: '2026-08-01' } } as Player;
    const s = { experimentalIndependentRollover: true, userClubId: 'b', inbox: [], transferListed: [], nextId: 1 } as unknown as GameState;
    expect(dailyTransferRequest(s, p, '2026-08-01')).toBe(false);
    s.userClubId = 'a';
    expect(dailyTransferRequest(s, p, '2026-08-01')).toBe(true);
    expect(s.inbox[0].choice?.question).toBe('leave');
    s.inbox = [];
    expect(dailyTransferRequest(s, p, '2026-08-02')).toBe(false);
  });
});
