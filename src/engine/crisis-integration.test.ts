import { expect, it } from 'vitest';
import { boardConfidence } from './career';
import { dailyMoralePressure } from './daily-morale';
import { boardTarget, newGame, squadOf } from './game';
import { crisisEffects } from './manager-support';

it('applies reversible board confidence and daily-morale pressure in independent careers', () => {
  const s = newGame({ seed: 23, userClubId:'ash', managerName:'Crisis', currency:'EUR', experimentalIndependentRollover:true });
  const ft = squadOf(s,s.userClubId).filter(p => p.squad === 'First team');
  for (const p of ft) (s.playerTrust ??= {})[p.id] = {score: 20, updatedOn:'2026-08-14'};
  const target = boardTarget(s,s.userClubId);
  const baseline = boardConfidence(s,target);
  s.managerUnrest = {clubId:s.userClubId,date:'2026-08-14',level:'crisis',streak:14,notifiedLevel:'crisis'};
  expect(boardConfidence(s,target)).toBe(Math.max(0,baseline-8));
  const p = ft[0];
  const ctx = { games:0, form:0, expectedShare:0.5, atmosphere:50, support:0 };
  expect(dailyMoralePressure(p,'2026-08-14',{...ctx,crisisPressure:crisisEffects(s).moralePressure})).toBeCloseTo(dailyMoralePressure(p,'2026-08-14',ctx)-0.1);
  for (const p of ft) s.playerTrust![p.id].score = 50;
  expect(boardConfidence(s,target)).toBe(baseline);
});
