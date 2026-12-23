import {describe,it,expect} from 'vitest';
import {recordScoreState,summarizeScoreStates,stateRate,stateShare,formationUsage,scoreStateAdvice,type MatchScoreStates} from './opposition-score-state';

const sides=[{formation:'4-3-3',instr:{press:'high',line:'high',onWin:'mixed'}},{formation:'4-4-2',instr:{press:'low',line:'deep',onWin:'counter'}}] as const;
describe('observed opposition score states',()=>{
  it('attributes a scoring step to its starting score and mirrors opponent outcomes',()=>{
    const m:MatchScoreStates=[{},{}];
    recordScoreState(m,3,[0,0],[1,0],[0,0],[.4,.1],sides);
    recordScoreState(m,2,[1,0],[1,1],[.4,.1],[.4,.6],sides);
    expect(m[0].level).toMatchObject({minutes:3,gf:1,ga:0,xg:.4,xga:.1,highPress:3,highLine:3,counter:0,formations:{'4-3-3':3}});
    expect(m[1].trailing).toMatchObject({minutes:2,gf:1,ga:0,xg:.5,xga:0,counter:2,highPress:0});
    expect(m[0].leading).toMatchObject({minutes:2,gf:0,ga:1,xg:0,xga:.5});
  });
  it('aggregates only tracked matches, and uses minutes instead of match counts for rates',()=>{
    const a:MatchScoreStates=[{},{}],b:MatchScoreStates=[{},{}];
    recordScoreState(a,30,[0,0],[1,0],[0,0],[.5,0],sides);
    recordScoreState(b,60,[0,0],[0,1],[0,0],[1,1],[{formation:'4-2-3-1'},sides[1]]);
    const r=summarizeScoreStates([{scoreStates:a[0]},{scoreStates:b[0]},{}]);
    const level=r.states.find(s=>s.state==='level')!;
    expect([r.played,r.tracked,level.matches,level.minutes]).toEqual([3,2,2,90]);
    expect(stateRate(level.xg,level.minutes)).toBe(1.5);
    expect(stateShare(level.highPress,level.minutes)).toBe(1/3);
    expect(formationUsage(level)).toEqual([['4-2-3-1',60],['4-3-3',30]]);
    expect(stateRate(0,0)).toBeNull();
  });
  it('gates preparation advice on both sample size and instruction frequency',()=>{
    const m:MatchScoreStates=[{},{}];
    recordScoreState(m,30,[0,0],[0,0],[0,0],[0,0],sides);
    const rows=Array.from({length:3},()=>({scoreStates:m[0]}));
    expect(scoreStateAdvice(summarizeScoreStates(rows.slice(0,2)).states)).toEqual([]);
    expect(scoreStateAdvice(summarizeScoreStates(rows).states).map(v=>v.kind)).toEqual(['press','line']);
    const other:MatchScoreStates=[{},{}];recordScoreState(other,90,[0,0],[0,0],[0,0],[0,0],[{formation:'4-3-3'},sides[1]]);
    expect(scoreStateAdvice(summarizeScoreStates([...rows,{scoreStates:other[0]}]).states)).toEqual([]);
  });
  it('ignores zero-duration steps and does not generate missing data',()=>{
    const m:MatchScoreStates=[{},{}];recordScoreState(m,0,[0,0],[0,0],[0,0],[0,0],sides);
    expect(m).toEqual([{},{}]);
    expect(summarizeScoreStates([{}, {scoreStates:m[0]}]).tracked).toBe(0);
  });
});
