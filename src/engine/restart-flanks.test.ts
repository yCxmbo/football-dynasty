import {describe,it,expect} from 'vitest';
import {DEFAULT_ROUTINES,enableRestartVariant,disableRestartVariant,restartRoutineForSide,restartVariant,hasRestartVariants,hasAttackingThrowRoutine,activeRoutineKeys,routineKey,type Routines} from './routines';
import {defaultRestartLayout} from './restart-layout';
import {saveSetPiecePlan,loadSetPiecePlan,type SetPieceLibraryState} from './set-piece-library';
import {setPieceReport} from './set-piece-analytics';
import type {Fixture} from './types';
const base=():Routines=>({...DEFAULT_ROUTINES,fk:'cross',fkTarget:'a',fkDefence:'wall',throwTaker:'c',throwDefence:'press',layouts:{fk:defaultRestartLayout('fk',['a','b'])}});
describe('free-kick and throw-in flanks',()=>{
  it('preserves legacy identity, mixed throw behaviour and keys',()=>{
    const r=base();expect(restartRoutineForSide(r,'fk','left')).toBe(r);
    expect(hasRestartVariants(r,'fk')).toBe(false);expect(hasAttackingThrowRoutine(r)).toBe(false);
    expect(activeRoutineKeys(r,'fk')).toEqual([routineKey(r,'fk')]);
    expect(activeRoutineKeys(r,'throwIn')).toEqual([]);
  });
  it('clones free kick settings and positions, resets assignments to automatic, isolates other restarts',()=>{
    const r=base();enableRestartVariant(r,'fk','right');
    const v=r.restartVariants!.right!.fk!;
    expect(v.layout).toEqual(r.layouts!.fk);v.layout![0].x=90;
    v.settings.fk='near';v.settings.fkTarget=undefined;v.settings.fkTaker='b';v.settings.throwDefence='aerial';
    const plan=restartRoutineForSide(r,'fk','right')!;
    expect(plan.fk).toBe('near');expect(plan.fkTarget).toBeUndefined();expect(plan.fkTaker).toBe('b');expect(plan.throwDefence).toBe('press');
    expect(r.layouts!.fk![0].x).toBe(35);expect(restartRoutineForSide(r,'fk','left')).toBe(r);
    disableRestartVariant(r,'fk','right');expect(restartVariant(r,'fk','right')).toBeUndefined();
  });
  it('activates pure side-specific throw-ins and trains only modeled attack configurations',()=>{
    const r=base();enableRestartVariant(r,'throwIn','left');r.restartVariants!.left!.throwIn!.settings.throwIn='long';
    expect(hasAttackingThrowRoutine(r)).toBe(true);
    const active=restartRoutineForSide(r,'throwIn','left')!;
    expect(active.throwIn).toBe('long');expect(activeRoutineKeys(r,'throwIn')).toEqual([routineKey(active,'throwIn')]);
    enableRestartVariant(r,'throwIn','right');r.restartVariants!.right!.throwIn!.settings.throwIn='quick';
    expect(activeRoutineKeys(r,'throwIn')).toHaveLength(2);
    disableRestartVariant(r,'throwIn','left');disableRestartVariant(r,'throwIn','right');expect(hasAttackingThrowRoutine(r)).toBe(false);
  });
  it('isolates defensive overrides and saves/reloads all flanks without aliasing',()=>{
    const r=base();enableRestartVariant(r,'fkDefence','left');enableRestartVariant(r,'throwDefence','right');
    r.restartVariants!.left!.fkDefence!.settings.fkDefence='aerial';r.restartVariants!.right!.throwDefence!.settings.throwDefence='compact';
    expect(restartRoutineForSide(r,'fkDefence','left')!.fkDefence).toBe('aerial');expect(restartRoutineForSide(r,'fkDefence','right')!.fkDefence).toBe('wall');
    const s:SetPieceLibraryState={userClubId:'ash',routines:r};saveSetPiecePlan(s,'Wide restarts');
    r.restartVariants!.right!.throwDefence!.settings.throwDefence='mixed';
    expect(loadSetPiecePlan(s,'Wide restarts')).toBe(true);expect(restartRoutineForSide(s.routines,'throwDefence','right')!.throwDefence).toBe('compact');
  });
  it('counts tracked flank performance separately from unspecified data',()=>{
    const outcomes=[{side:0,kind:'free kick',restartSide:'left',goal:true,xg:.1},{side:1,kind:'throw-in',restartSide:'right',goal:false,xg:.04},{side:0,kind:'free kick',goal:false,xg:.02}].map(o=>({...o,minute:1,attackKey:'plan',defenceKey:'plan'}));
    const fixtures=[{id:'x',date:'2026-01-01',comp:'league',homeId:'ash',awayId:'other',result:{analysis:{setPieceOutcomes:outcomes}}}] as unknown as Fixture[];
    const report=setPieceReport(fixtures,'ash');
    expect(report.freeKickFlanks.left.for.goals).toBe(1);expect(report.freeKickFlanks.unknown.for.attempts).toBe(1);expect(report.throwInFlanks.right.against.attempts).toBe(1);
  });
});
