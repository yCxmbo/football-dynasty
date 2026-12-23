import {describe,it,expect} from 'vitest';
import {recordTacticalPeriod,tacticalPerformance,per90,type TacticalPeriod,type TacticalShape} from './tactical-performance';
import type {Fixture} from './types';
import type {AutomationPeriod} from './tactical-automation';

const shape:TacticalShape={base:'4-3-3',attack:'4-2-4',defence:'4-4-2'};
const outcome={goalsFor:1,goalsAgainst:0,xgFor:0.5,xgAgainst:0.2};
const p=(from:number,to:number):TacticalPeriod=>({...shape,...outcome,from,to});
const rule=(change:AutomationPeriod['change'],index=0):AutomationPeriod=>({from:80,to:89,rule:index,since:80,action:'custom',change,...outcome});
const fixture=(id:string,date:string,side:0|1,periods:TacticalPeriod[],rules:AutomationPeriod[]=[],comp='league')=>{
  const tacticalPeriods=[[],[]] as TacticalPeriod[][],automationPeriods=[[],[]] as AutomationPeriod[][];
  tacticalPeriods[side]=periods;automationPeriods[side]=rules;
  return {id,date,matchday:1,homeId:side===0?'us':'opponent',awayId:side===1?'us':'opponent',comp,result:{analysis:{tacticalPeriods,automationPeriods}}} as unknown as Fixture;
};
describe('multi-match tactical performance',()=>{
  it('coalesces only contiguous minutes with identical phase shapes',()=>{
    const periods:TacticalPeriod[]=[];
    recordTacticalPeriod(periods,shape,1,1,outcome);
    recordTacticalPeriod(periods,shape,2,2,outcome);
    recordTacticalPeriod(periods,{...shape,attack:'3-4-3'},3,3,outcome);
    recordTacticalPeriod(periods,shape,5,5,outcome);
    expect(periods.map(p=>[p.from,p.to,p.goalsFor])).toEqual([[1,2,2],[3,3,1],[5,5,1]]);
  });
  it('uses actual minutes, side-specific records and distinct match counts',()=>{
    const matches=[fixture('a','2026-01-01',0,[p(1,20),p(31,40)]),fixture('b','2026-01-02',1,[p(1,30)]),fixture('c','2026-01-03',0,[]),fixture('friendly','2026-01-04',0,[p(1,90)],[],'friendly')];
    const r=tacticalPerformance(matches,'us');
    expect([r.played,r.trackedMatches,r.trackedMinutes]).toEqual([3,2,60]);
    expect(r.shapes[0]).toMatchObject({matches:2,minutes:60,goalsFor:3,xgFor:1.5});
    expect(per90(r.shapes[0].xgFor,60)).toBe(2.25);
    expect(per90(0,0)).toBeNull();
    expect(tacticalPerformance(matches,'us',1).shapes).toEqual([]);
    expect(tacticalPerformance(matches,'missing').played).toBe(0);
  });
  it('groups equivalent automatic responses regardless of rule index or key order',()=>{
    const r=tacticalPerformance([fixture('a','2026-01-01',0,[],[rule({press:'low',tempo:'slow'}),rule({tempo:'slow',press:'low'},1)]),fixture('b','2026-01-02',1,[],[rule({press:'low',tempo:'slow'}),rule({press:'high'})])],'us');
    expect(r.ruleMatches).toBe(2);
    expect(r.responses.map(x=>[x.minutes,x.matches])).toEqual([[30,2],[10,1]]);
  });
  it('does not infer tracking from older full-time snapshots',()=>{
    const old=fixture('a','2026-01-01',0,[]);
    delete old.result!.analysis;
    const r=tacticalPerformance([old],'us');
    expect([r.played,r.trackedMatches,r.ruleMatches]).toEqual([1,0,0]);
  });
});
