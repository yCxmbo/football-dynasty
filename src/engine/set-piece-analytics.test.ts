import {describe,expect,it} from 'vitest';
import type {Fixture,SetPieceOutcome} from './types';
import {setPieceReport,conversionRate} from './set-piece-analytics';
const event: SetPieceOutcome={side:0,minute:20,kind:'corner',attackKey:'corner:near:mixed:normal',defenceKey:'cornerDefence:zonal:none',xg:.03,goal:true,takerId:'a',receiverId:'b'};
function fixture(id:string,day:number,outcomes?:SetPieceOutcome[],away=false):Fixture {
  return {id,date:'2026-08-'+String(day).padStart(2,'0'),matchday:day,homeId:away?'other':'club',awayId:away?'club':'other',comp:'league',round:'League',result:{analysis:outcomes===undefined?undefined:{xg:[],chances:[],setPieceOutcomes:outcomes}}} as unknown as Fixture;
}
describe('set-piece analytics',()=>{
  it('excludes untracked records but includes tracked matches with zero outcomes',()=>{
    const r=setPieceReport([fixture('a',1),fixture('b',2,[]),fixture('c',3,[event])],'club');
    expect(r.played).toBe(3);expect(r.tracked).toBe(2);expect(r.totals.for.attempts).toBe(1);
    expect(conversionRate(r.totals.for)).toBe(100);expect(conversionRate(r.totals.against)).toBeNull();
  });
  it('uses the correct side and routine keys, counts unsuccessful restarts and contributions',()=>{
    const r=setPieceReport([fixture('a',1,[event,{...event,goal:false,xg:0},{...event,side:1,goal:false,xg:.02}],true)],'club');
    expect(r.totals.against).toEqual({attempts:2,goals:1,xg:.03});
    expect(r.totals.for).toEqual({attempts:1,goals:0,xg:.02});
    expect(r.routines.defence[event.defenceKey].attempts).toBe(2);
    expect(r.players.a.deliveries).toBe(1);
    const home=setPieceReport([fixture('b',2,[event,{...event,kind:'penalty',attackKey:'penalty',defenceKey:'penalty',receiverId:'a',xg:.76}])],'club');
    expect(home.players.a.assists).toBe(1);expect(home.players.a.goals).toBe(1);expect(home.players.b.goals).toBe(1);
  });
  it('applies match windows before filtering for tracked data',()=>{
    const r=setPieceReport([fixture('a',1,[event]),fixture('b',2,[]) ,fixture('c',3)],'club',2);
    expect(r.played).toBe(2);expect(r.tracked).toBe(1);expect(r.totals.for.attempts).toBe(0);
    expect(r.trend.map(t=>t.id)).toEqual(['b']);
  });
});
