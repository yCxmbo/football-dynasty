import {describe,expect,it} from 'vitest';
import {newGame,playMatchday,startUserMatch,userFixture} from './game';
import {DEFAULT_ROUTINES,routineKey,learnRoutineKey} from './routines';
import {defaultRestartLayout} from './restart-layout';
import {saveSetPiecePlan,loadSetPiecePlan} from './set-piece-library';
import {compactJSON,expandJSON} from '../savecodec';

describe('saved set-piece plans in competitive matches',()=>{
  it('applies the recalled plan rather than the most recently edited working settings',()=>{
    const s=newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    const ids=s.lineup.filter(id=>s.players[id]&&s.players[id].pos!=='GK');
    s.routines={...DEFAULT_ROUTINES,corner:'far',fk:'cross',layouts:{corner:defaultRestartLayout('corner',ids)},takerPriorities:{corner:[ids[0]]}};
    const key=routineKey(s.routines,'corner');
    learnRoutineKey(s.routines,s.userClubId,key,15);
    saveSetPiecePlan(s,'Aerial');
    s.routines.corner='short';
    s.routines.layouts=undefined;
    const restored=expandJSON(compactJSON(s));
    expect(loadSetPiecePlan(restored,'Aerial')).toBe(true);
    const lm=startUserMatch(restored)!;
    const side=lm.home.user?lm.home:lm.away;
    expect(side.routines?.corner).toBe('far');
    expect(side.routines?.layouts?.corner).toEqual(defaultRestartLayout('corner',ids));
    expect(side.routines?.takerPriorities?.corner).toEqual([ids[0]]);
    expect(side.routines?.familiarity?.scores[key]).toBe(65);
  });
});
