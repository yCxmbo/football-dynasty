import {describe,expect,it} from 'vitest';
import {recordScoreState,type MatchScoreStates} from './opposition-score-state';
import {historicalMatches,summarizeHistory,historicalTendencies} from './opposition-history';
import type {Fixture} from './types';
function fixture(id:string,day:number,away=false,tracked=true):Fixture{
  return {id,date:'2026-08-'+String(day).padStart(2,'0'),matchday:day,homeId:away?'other':'club',awayId:away?'club':'other',comp:'league',round:'League',result:{score:[2,1],stats:{xg:[1.8,.9],possession:[60,40],shots:[12,6],passAcc:[82,70]},...(tracked?{tacticalSnapshot:{model:'live',sides:[{formation:'4-3-3',press:'high'},{formation:'4-4-2',press:'low'}]}}:{})}} as unknown as Fixture;
}
describe('historical opposition performance',()=>{
  it('orients statistics and tactical snapshots from the selected club perspective',()=>{
    const rows=historicalMatches([fixture('a',1),fixture('b',2,true)],'club');
    expect(rows.map(r=>r.result)).toEqual(['L','W']);
    expect(rows[0]).toMatchObject({gf:1,ga:2,xg:.9,xga:1.8,formation:'4-4-2',press:'low',venue:'away'});
    expect(summarizeHistory(rows)).toMatchObject({n:2,w:1,l:1,gf:3,ga:3,possession:50});
  });
  it('selects score-state tracking from the correct side',()=>{
    const a=fixture('a',1,true),m:MatchScoreStates=[{},{}];
    recordScoreState(m,3,[1,0],[1,0],[0,0],[.2,.1],[{formation:'4-3-3'},{formation:'4-4-2'}]);
    a.result!.scoreStates=m;
    expect(historicalMatches([a],'club')[0].scoreStates?.trailing).toMatchObject({minutes:3,xg:.1,xga:.2});
  });
  it('excludes future, same-matchday and friendly results',()=>{
    const before=fixture('next',3);
    const rows=historicalMatches([fixture('a',1),{...fixture('b',2),comp:'friendly'},before,fixture('later',4)],'club',before);
    expect(rows.map(r=>r.id)).toEqual(['a']);
  });
  it('excludes missing historical snapshots from tendency counts and supports empty samples',()=>{
    const rows=historicalMatches([fixture('a',1),fixture('b',2,false,false)],'club');
    expect(historicalTendencies(rows,'formation')).toEqual([['4-3-3',1]]);
    expect(summarizeHistory([]).xg).toBeNull();
  });
});
