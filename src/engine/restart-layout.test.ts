import {describe,expect,it} from 'vitest';
import {defaultRestartLayout,moveRestartMarker,normalizeRestartLayout,restartLayoutKey,restartReceiverFactor,restartAttackFactor,restartDefenceFactor,restartCounterFactor} from './restart-layout';
import {DEFAULT_ROUTINES,ROUTINE_KINDS,routineKey,routineKnowledge,learnRoutineKey,type Routines} from './routines';

const ids=Array.from({length:10},(_,i)=>'p'+i);
const players=ids.map(id=>({id,attrs:{Heading:18,'Jumping Reach':18,'Off the Ball':18,Marking:18,Positioning:18,Anticipation:18}}));
describe('custom restart positioning',()=>{
  it('produces valid distinct layouts for all six restart types',()=>{
    for(const kind of ROUTINE_KINDS){
      const layout=defaultRestartLayout(kind,ids);
      expect(layout.length).toBe(10);expect(normalizeRestartLayout(layout)).toEqual(layout);
    }
  });
  it('snaps movement and prevents collisions, invalid values and duplicate players',()=>{
    const layout=defaultRestartLayout('corner',ids);
    expect(moveRestartMarker(layout,'p0',66,79)).toBeUndefined();
    expect(moveRestartMarker(layout,'p0',12,88)?.[0]).toEqual({id:'p0',x:10,y:90});
    expect(moveRestartMarker(layout,'p0',NaN,20)).toBeUndefined();
    expect(normalizeRestartLayout([...layout,{id:'p0',x:10,y:10}])).toBeUndefined();
    expect(normalizeRestartLayout([{id:'a',x:20,y:20},{id:'a',x:50,y:50}])).toBeUndefined();
  });
  it('preserves legacy conversion and risk, ignores invalid and wholly unavailable layouts',()=>{
    for(const r of [undefined,DEFAULT_ROUTINES,{...DEFAULT_ROUTINES,layouts:{corner:[{id:'gone',x:20,y:20}],cornerDefence:[{id:'gone',x:20,y:20}]}}]){
      expect(restartAttackFactor(r,'corner',players)).toBe(1);
      expect(restartDefenceFactor(r,'cornerDefence',DEFAULT_ROUTINES,players)).toBe(1);
      expect(restartCounterFactor(r,'corner',players)).toBe(1);
    }
  });
  it('rewards nearby eligible receivers and ignores the taker or missing players in attack factors',()=>{
    const r:Routines={...DEFAULT_ROUTINES,corner:'near',layouts:{corner:[{id:'p0',x:30,y:20},{id:'p1',x:40,y:30},{id:'p2',x:45,y:80}]}};
    expect(restartReceiverFactor(r,'corner','p0')).toBeGreaterThan(restartReceiverFactor(r,'corner','p2'));
    expect(restartAttackFactor(r,'corner',players)).toBeGreaterThan(restartAttackFactor(r,'corner',players.filter(p=>p.id!=='p0'&&p.id!=='p1')));
    expect(restartAttackFactor(r,'corner',players)).toBeLessThanOrEqual(1.08);
  });
  it('uses active defending markers and stay-back positions for protection',()=>{
    const r:Routines={...DEFAULT_ROUTINES,layouts:{cornerDefence:defaultRestartLayout('cornerDefence',ids),corner:defaultRestartLayout('corner',ids)}};
    expect(restartDefenceFactor(r,'cornerDefence',{...DEFAULT_ROUTINES,corner:'near'},players)).toBeLessThan(restartDefenceFactor(r,'cornerDefence',{...DEFAULT_ROUTINES,corner:'near'},players.filter(p=>p.id==='p9')));
    expect(restartCounterFactor(r,'corner',players)).toBeLessThan(restartCounterFactor(r,'corner',players.filter(p=>!['p0','p1'].includes(p.id))));
  });
  it('keys familiarity by layout geometry, not player identity or array order',()=>{
    const layout=defaultRestartLayout('corner',ids),r:Routines={...DEFAULT_ROUTINES,layouts:{corner:layout}};
    const key=routineKey(r,'corner');
    learnRoutineKey(r,'club',key,20);
    expect(routineKnowledge(r,'corner','club')).toBe(70);
    expect(restartLayoutKey([...layout].reverse())).toBe(restartLayoutKey(layout));
    expect(restartLayoutKey(layout.map((p,i)=>({...p,id:'new'+i})))).toBe(restartLayoutKey(layout));
    const copy=JSON.parse(JSON.stringify(r)) as Routines;
    copy.layouts!.corner=moveRestartMarker(layout,'p0',10,90)!;
    expect(routineKnowledge(copy,'corner','club')).toBe(50);
    copy.layouts!.corner=layout;expect(routineKnowledge(copy,'corner','club')).toBe(70);
    expect(routineKey(DEFAULT_ROUTINES,'corner')).toBe('corner:mixed:mixed:normal');
  });
});
