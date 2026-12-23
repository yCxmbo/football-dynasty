import {describe,it,expect} from 'vitest';
import {DEFAULT_ROUTINES,enableCornerVariant,disableCornerVariant,cornerRoutineForSide,cornerDisplayX,activeRoutineKeys,routineKey,hasCornerVariants,type Routines} from './routines';
import {defaultRestartLayout,restartReceiverFactor} from './restart-layout';
import {saveSetPiecePlan,loadSetPiecePlan,type SetPieceLibraryState} from './set-piece-library';
import {setPieceReport} from './set-piece-analytics';
import type {Fixture} from './types';

const routine=():Routines=>({...DEFAULT_ROUTINES,corner:'near',cornerTarget:'a',cornerOutlet:'b',layouts:{corner:defaultRestartLayout('corner',['a','b'])}});
describe('separate corner flanks',()=>{
  it('falls back without changing legacy routine identity or keys',()=>{
    const r=routine();
    expect(cornerRoutineForSide(r,'left','attack')).toBe(r);
    expect(cornerRoutineForSide(undefined,'left','defence')).toBeUndefined();
    expect(activeRoutineKeys(r,'corner')).toEqual([routineKey(r,'corner')]);
    expect(hasCornerVariants(r,'attack')).toBe(false);
  });
  it('clones general settings and layouts independently and can reset to automatic',()=>{
    const r=routine();enableCornerVariant(r,'right','attack');
    const a=r.cornerVariants!.right!.attack!;
    expect(a.layout).toEqual(r.layouts!.corner);
    a.layout![0].x=90;a.corner='far';a.cornerTarget=undefined;
    expect(r.layouts!.corner![0].x).toBe(35);
    expect(cornerRoutineForSide(r,'right','attack')!.corner).toBe('far');
    expect(cornerRoutineForSide(r,'right','attack')!.cornerTarget).toBeUndefined();
    a.layout=undefined;
    expect(cornerRoutineForSide(r,'right','attack')!.layouts!.corner).toBeUndefined();
    expect(cornerRoutineForSide(r,'left','attack')).toBe(r);
    disableCornerVariant(r,'right','attack');
    expect(hasCornerVariants(r,'attack')).toBe(false);
  });
  it('keeps attacking and defensive variants separate, including explicit outlet removal',()=>{
    const r=routine();enableCornerVariant(r,'left','attack');enableCornerVariant(r,'left','defence');
    r.cornerVariants!.left!.attack!.corner='short';
    r.cornerVariants!.left!.defence!.cornerMarking='zonal';
    r.cornerVariants!.left!.defence!.cornerOutlet=undefined;
    expect(cornerRoutineForSide(r,'left','attack')!.cornerOutlet).toBe('b');
    expect(cornerRoutineForSide(r,'left','defence')!.cornerOutlet).toBeUndefined();
    expect(cornerRoutineForSide(r,'left','defence')!.corner).toBe('near');
    expect(cornerRoutineForSide(r,'left','defence')!.cornerMarking).toBe('zonal');
    disableCornerVariant(r,'left','attack');expect(hasCornerVariants(r,'defence')).toBe(true);
  });
  it('mirrors screen coordinates reversibly and uses canonical target geometry',()=>{
    expect(cornerDisplayX(25,'right')).toBe(75);
    expect(cornerDisplayX(cornerDisplayX(25,'right'),'right')).toBe(25);
    const r=routine();enableCornerVariant(r,'right','attack');
    r.cornerVariants!.right!.attack!.layout=[{id:'a',x:25,y:20},{id:'b',x:75,y:20}];
    const resolved=cornerRoutineForSide(r,'right','attack')!;
    expect(restartReceiverFactor(resolved,'corner','a')).toBeGreaterThan(restartReceiverFactor(resolved,'corner','b'));
  });
  it('deduplicates identical active familiarity keys and snapshots independent flank plans',()=>{
    const r=routine();enableCornerVariant(r,'left','attack');enableCornerVariant(r,'right','attack');
    expect(activeRoutineKeys(r,'corner')).toHaveLength(1);
    r.cornerVariants!.right!.attack!.corner='short';
    expect(activeRoutineKeys(r,'corner')).toHaveLength(2);
    const s:SetPieceLibraryState={userClubId:'ash',routines:r};saveSetPiecePlan(s,'Corners');
    r.cornerVariants!.right!.attack!.corner='far';
    expect(loadSetPiecePlan(s,'Corners')).toBe(true);
    expect(s.routines!.cornerVariants!.right!.attack!.corner).toBe('short');
  });
  it('aggregates known flanks while classifying older events as unspecified',()=>{
    const outcomes=[{side:0,kind:'corner',restartSide:'left',goal:true,xg:.1},{side:1,kind:'corner',restartSide:'right',goal:false,xg:.2},{side:0,kind:'corner',goal:false,xg:.03}].map(o=>({...o,minute:1,attackKey:'corner',defenceKey:'cornerDefence'}));
    const fixtures=[{id:'x',date:'2026-01-01',comp:'league',homeId:'ash',awayId:'other',result:{analysis:{setPieceOutcomes:outcomes}}}] as unknown as Fixture[];
    const report=setPieceReport(fixtures,'ash');
    expect(report.cornerFlanks.left.for.goals).toBe(1);
    expect(report.cornerFlanks.right.against.attempts).toBe(1);
    expect(report.cornerFlanks.unknown.for.attempts).toBe(1);
  });
});
