import {describe,it,expect} from 'vitest';
import {newGame,playMatchday,startUserMatch,userFixture} from './game';
import {runToEnd} from './live';
import {DEFAULT_ROUTINES,enableCornerVariant,cornerRoutineForSide,routineKey,activeRoutineKeys,type Routines} from './routines';
import {setPieceTrainingWeek} from './set-piece-training';
import {squadOf} from './game';

describe('corner flanks in training and matches',()=>{
  it('learns configured routines and records the actual resolved side in competitive play',()=>{
    const s=newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    const r:Routines=s.routines={...DEFAULT_ROUTINES};
    for(const side of ['left','right'] as const){enableCornerVariant(r,side,'attack');enableCornerVariant(r,side,'defence');}
    r.cornerVariants!.left!.attack!.corner='near';r.cornerVariants!.right!.attack!.corner='far';
    r.cornerVariants!.left!.defence!.cornerMarking='man';r.cornerVariants!.right!.defence!.cornerMarking='zonal';
    s.training.week.Mon=['setpieces','setpieces'];
    setPieceTrainingWeek(s,squadOf(s,s.userClubId));
    for(const kind of ['corner','cornerDefence'] as const)for(const key of activeRoutineKeys(r,kind))expect(r.familiarity!.scores[key]).toBeGreaterThan(50);
    const lm=startUserMatch(s)!;const user=lm.home.user?0:1;
    runToEnd(lm);
    const corners=lm.analysis?.setPieceOutcomes?.filter(o=>o.kind==='corner')??[];
    expect(corners.length).toBeGreaterThan(0);
    for(const o of corners){
      expect(o.restartSide==='left'||o.restartSide==='right').toBe(true);
      if(o.side===user)expect(o.attackKey).toBe(routineKey(cornerRoutineForSide(r,o.restartSide,'attack')!,'corner'));
      else expect(o.defenceKey).toBe(routineKey(cornerRoutineForSide(r,o.restartSide,'defence')!,'cornerDefence'));
    }
  });
});
