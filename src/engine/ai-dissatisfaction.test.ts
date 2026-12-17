import { expect, it } from 'vitest';
import { applyAITransferRequests } from './ai-dissatisfaction';
import type { GameState, Player } from './types';
const date = '2026-08-01';
function fixture(n: number): GameState {
  const players = Object.fromEntries(Array.from({length:n}, (_,i) => [String(i), { id:String(i), clubId:'ai', squad:'First team', pos:'CM', ability:100, injuredFor:0, dailyDissatisfaction:{score:95,date} } as Player]));
  return { experimentalIndependentRollover:true, userClubId:'human', players, clubs:{ai:{league:'league'}}, transferListedAI:[] } as unknown as GameState;
}
it('caps listings and does not duplicate them', () => {
  const s = fixture(25);
  expect(applyAITransferRequests(s,date)).toBe(2);
  expect(s.transferListedAI).toHaveLength(2);
  expect(applyAITransferRequests(s,date)).toBe(0);
});
it('protects thin squads and human clubs', () => {
  expect(applyAITransferRequests(fixture(22),date)).toBe(0);
  const s = fixture(25); s.userClubId='ai';
  expect(applyAITransferRequests(s,date)).toBe(0);
});
