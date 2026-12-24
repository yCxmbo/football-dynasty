import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {recordScoutingIntel,ageScoutingIntel,scoutingFreshness,effectiveKnowledge} from './scouting-intel';
import {scoutingEvaluation,attributeEstimate} from './scouting-evaluation';
import {knowledgeOf} from './transfers';
const game=()=>{
  const s=newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
  const p=Object.values(s.players).find(p=>p.clubId!=='ash'&&s.clubs[p.clubId]?.league&&!p.id.startsWith('nt-'))!;
  return {s,p};
};
describe('scouting intelligence',()=>{
  it('preserves undated legacy knowledge, ages dated reports and refreshes without duplicate loss',()=>{
    const {s,p}=game();s.knowledge[p.id]=100;s.today='2026-07-01';
    expect(knowledgeOf(s,p)).toBe(100);expect(scoutingFreshness(s,p).freshness).toBe('undated');
    recordScoutingIntel(s,p,100,'profile');
    s.today='2026-09-29'; // exactly 90 days
    expect(knowledgeOf(s,p)).toBe(95);expect(scoutingFreshness(s,p).freshness).toBe('stale');
    expect(s.knowledge[p.id]).toBe(100);
    ageScoutingIntel(s);ageScoutingIntel(s);expect(s.knowledge[p.id]).toBe(95);expect(knowledgeOf(s,p)).toBe(95);
    s.today='2026-10-29';expect(effectiveKnowledge(s,p)).toBe(90);ageScoutingIntel(s);expect(s.knowledge[p.id]).toBe(90);
    recordScoutingIntel(s,p,100,'observation');expect(scoutingFreshness(s,p).freshness).toBe('fresh');
    expect(scoutingFreshness(s,p).source).toBe('observation');expect(knowledgeOf(s,p)).toBe(100);
    migrate(s);expect(s.scoutingIntel?.[p.id].lastSeen).toBe('2026-10-29');
  });
  it('never decays own players or exposes qualitative ratings below the scouting threshold',()=>{
    const {s,p}=game(),own=Object.values(s.players).find(p=>p.clubId==='ash')!;
    s.today='2026-07-01';s.knowledge[p.id]=59;recordScoutingIntel(s,p,59,'network');
    expect(scoutingEvaluation(s,p)).toMatchObject({strengths:[],weaknesses:[],suitability:'unknown',confidence:'low'});
    expect(knowledgeOf(s,own)).toBe(100);expect(attributeEstimate(20,60)).toEqual([18,20]);
    expect(attributeEstimate(1,60)).toEqual([1,3]);expect(attributeEstimate(12,100)).toEqual([12,12]);
    recordScoutingIntel(s,p,80,'profile');
    const r=scoutingEvaluation(s,p);expect(r.confidence).toBe('high');
    expect(r.strengths.every(a=>a.low>=14)).toBe(true);expect(r.weaknesses.every(a=>a.high<=10)).toBe(true);
    s.today='2036-07-01';ageScoutingIntel(s);expect(knowledgeOf(s,p)).toBe(25);
    expect(knowledgeOf(s,own)).toBe(100);
  });
});
