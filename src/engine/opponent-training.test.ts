import { describe, expect, it } from 'vitest';
import { newGame, nextUserFixture, squadOf } from './game';
import { oppositionReport, oppositionTrainingWeek, rehearsalProgress, rehearsalBoost, setPrep } from './opposition';
const game = () => newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('opponent-specific rehearsal',()=>{
  it('requires an explicit focus and scheduled preparation sessions',()=>{
    const s=game(),f=nextUserFixture(s)!;
    const r=oppositionReport(s,f)!;
    oppositionTrainingWeek(s,squadOf(s,s.userClubId));
    expect(rehearsalProgress(s,f,r)).toBe(0);
    setPrep(s,f.id,{focus:'mid'});
    oppositionTrainingWeek(s,squadOf(s,s.userClubId));
    expect(rehearsalProgress(s,f,r)).toBeGreaterThan(0);
  });
  it('caps progress and grants no rehearsal bonus for a negative edge',()=>{
    const s=game(),f=nextUserFixture(s)!;
    const r=oppositionReport(s,f)!;
    setPrep(s,f.id,{focus:'mid'});
    for(let i=0;i<10;i++) oppositionTrainingWeek(s,squadOf(s,s.userClubId));
    expect(rehearsalProgress(s,f,r)).toBe(100);
    expect(rehearsalBoost(s,f,{...r,edges:{...r.edges,midfield:4}})).toBeCloseTo(1.01);
    expect(rehearsalBoost(s,f,{...r,edges:{...r.edges,midfield:-4}})).toBe(1);
  });
  it('invalidates progress when formations or selected focus change',()=>{
    const s=game(),f=nextUserFixture(s)!;
    const r=oppositionReport(s,f)!;
    setPrep(s,f.id,{focus:'mid'});
    oppositionTrainingWeek(s,squadOf(s,s.userClubId));
    expect(rehearsalProgress(s,f,{...r,formation:r.formation==='4-4-2'?'4-3-3':'4-4-2'})).toBe(0);
    setPrep(s,f.id,{focus:'def'});
    expect(rehearsalProgress(s,f,r)).toBe(0);
  });
});
