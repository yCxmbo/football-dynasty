import {describe,expect,it} from 'vitest';
import {newGame,playMatchday,startUserMatch,userFixture} from './game';
import {runToEnd} from './live';
import {defaultRestartLayout} from './restart-layout';
import {DEFAULT_ROUTINES,routineKey} from './routines';

describe('custom restart layouts in saved careers and matches',()=>{
  it('round-trips separate restart layouts into the live match and records the configured routine key',()=>{
    const s=newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    const ids=s.lineup.filter(id=>s.players[id]&&s.players[id].pos!=='GK');
    s.routines={...DEFAULT_ROUTINES,corner:'near',fk:'cross',throwIn:'short',layouts:{
      corner:defaultRestartLayout('corner',ids),fk:defaultRestartLayout('fk',ids),throwIn:defaultRestartLayout('throwIn',ids),
      cornerDefence:defaultRestartLayout('cornerDefence',ids),fkDefence:defaultRestartLayout('fkDefence',ids),throwDefence:defaultRestartLayout('throwDefence',ids)
    }};
    const restored=JSON.parse(JSON.stringify(s)) as typeof s,lm=startUserMatch(restored)!;
    const key=lm.home.user?'home':'away',si=key==='home'?0:1;
    expect(lm[key].routines?.layouts).toEqual(s.routines.layouts);
    const markerKey=routineKey(s.routines,'corner');
    expect(markerKey).toContain(':layout:');
    runToEnd(lm);
    expect(lm.done).toBe(true);
    for(const e of lm.analysis?.setPieceOutcomes??[]){
      if(e.kind==='corner'&&e.side===si)expect(e.attackKey).toBe(markerKey);
      expect(Number.isFinite(e.xg)).toBe(true);
    }
  });
});
