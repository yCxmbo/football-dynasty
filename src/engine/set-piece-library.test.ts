import {describe,expect,it} from 'vitest';
import {DEFAULT_ROUTINES,routineKey,learnRoutineKey,routineKnowledge} from './routines';
import {defaultRestartLayout} from './restart-layout';
import {saveSetPiecePlan,loadSetPiecePlan,replaceSetPiecePlan,renameSetPiecePlan,deleteSetPiecePlan,setPiecePlans,SET_PIECE_PLAN_LIMIT,type SetPieceLibraryState} from './set-piece-library';
import {compactJSON,expandJSON} from '../savecodec';
import type {GameState} from './types';

const state=():SetPieceLibraryState=>({userClubId:'ash',routines:{...DEFAULT_ROUTINES,corner:'near',fk:'cross',throwIn:'long',cornerMarking:'zonal',specialists:{near:'a'},takerPriorities:{cornerLeft:['a','b']},layouts:{corner:defaultRestartLayout('corner',['a','b']),fk:defaultRestartLayout('fk',['a','b'])}}});
describe('club set-piece plan library',()=>{
  it('loads an independent copy of the complete snapshot, including optional assignments',()=>{
    const s=state();
    expect(saveSetPiecePlan(s,' Aerial ')).toBe(true);
    s.routines!.layouts!.corner![0].x=90;
    s.routines!.takerPriorities!.cornerLeft!.reverse();
    s.routines!.specialists!.near='other';
    s.routines!.corner='short';
    expect(loadSetPiecePlan(s,'Aerial')).toBe(true);
    expect(s.routines).toEqual(state().routines);
    s.routines!.layouts!.corner![0].x=95;
    expect(setPiecePlans(s)[0].settings.layouts!.corner![0].x).toBe(35);
  });
  it('keeps learned familiarity by actual settings, rather than by snapshot name',()=>{
    const s=state(),key=routineKey(s.routines!,'corner');
    learnRoutineKey(s.routines!,'ash',key,20);
    saveSetPiecePlan(s,'Aerial');
    expect(setPiecePlans(s)[0].settings).not.toHaveProperty('familiarity');
    s.routines!.corner='short';
    learnRoutineKey(s.routines!,'ash',routineKey(s.routines!,'corner'),5);
    loadSetPiecePlan(s,'Aerial');
    expect(routineKnowledge(s.routines,'corner','ash')).toBe(70);
    expect(Object.keys(s.routines!.familiarity!.scores)).toHaveLength(2);
  });
  it('duplicates, renames, replaces and deletes without changing the working routine',()=>{
    const s=state();saveSetPiecePlan(s,'Aerial');
    s.routines!.corner='short';
    expect(saveSetPiecePlan(s,'Copy','Aerial')).toBe(true);
    expect(renameSetPiecePlan(s,'Copy','Patient')).toBe(true);
    expect(setPiecePlans(s)[1].settings.corner).toBe('near');
    expect(replaceSetPiecePlan(s,'Patient')).toBe(true);
    expect(setPiecePlans(s)[1].settings.corner).toBe('short');
    expect(setPiecePlans(s)[0].settings.corner).toBe('near');
    expect(deleteSetPiecePlan(s,'Patient')).toBe(true);
    expect(s.routines!.corner).toBe('short');
    expect(setPiecePlans(s)).toHaveLength(1);
  });
  it('rejects invalid names, missing plans and a full library without mutation',()=>{
    const s=state();
    expect(saveSetPiecePlan(s,' ')).toBe(false);
    expect(saveSetPiecePlan(s,'x'.repeat(49))).toBe(false);
    saveSetPiecePlan(s,'First');
    expect(saveSetPiecePlan(s,' first ')).toBe(false);
    expect(saveSetPiecePlan(s,'Copy','missing')).toBe(false);
    expect(loadSetPiecePlan(s,'missing')).toBe(false);
    for(let i=1;i<SET_PIECE_PLAN_LIMIT;i++)expect(saveSetPiecePlan(s,'Plan '+i)).toBe(true);
    const before=JSON.stringify(s);
    expect(saveSetPiecePlan(s,'Extra')).toBe(false);
    expect(renameSetPiecePlan(s,'First','Plan 1')).toBe(false);
    expect(JSON.stringify(s)).toBe(before);
  });
  it('isolates clubs and restores the original club library on return',()=>{
    const s=state();saveSetPiecePlan(s,'Aerial');
    s.userClubId='other';expect(setPiecePlans(s)).toHaveLength(0);
    expect(loadSetPiecePlan(s,'Aerial')).toBe(false);
    saveSetPiecePlan(s,'Other');
    s.userClubId='ash';expect(setPiecePlans(s).map(p=>p.name)).toEqual(['Aerial']);
  });
  it('survives the real career save codec, including a legacy state with no library',()=>{
    const s={...state(),players:{}} as unknown as GameState;
    expect(setPiecePlans(expandJSON(compactJSON(s)))).toHaveLength(0);
    saveSetPiecePlan(s,'Aerial');
    const restored=expandJSON(compactJSON(s));
    restored.routines={...DEFAULT_ROUTINES};
    expect(loadSetPiecePlan(restored,'Aerial')).toBe(true);
    expect(restored.routines).toEqual(state().routines);
  });
});
