import {describe,it,expect} from 'vitest';
import {newGame,playMatchday,startUserMatch,userFixture,squadOf} from './game';
import {runToEnd,setPieceTaker} from './live';
import {DEFAULT_ROUTINES,enableRestartVariant,restartRoutineForSide,routineKey,activeRoutineKeys,type Routines} from './routines';
import {setPieceTrainingWeek} from './set-piece-training';
describe('free-kick and throw-in variants in matches',()=>{
  it('trains side-only throw-ins and tracks the resolved plans in competitive simulation',()=>{
    const s=newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    const r:Routines=s.routines={...DEFAULT_ROUTINES};
    for(const side of ['left','right'] as const)for(const kind of ['fk','fkDefence','throwIn','throwDefence'] as const)enableRestartVariant(r,kind,side);
    r.restartVariants!.left!.fk!.settings.fk='cross';r.restartVariants!.right!.fk!.settings.fk='shoot';
    r.restartVariants!.left!.throwIn!.settings.throwIn='long';r.restartVariants!.right!.throwIn!.settings.throwIn='quick';
    r.restartVariants!.left!.fkDefence!.settings.fkDefence='aerial';r.restartVariants!.right!.fkDefence!.settings.fkDefence='wall';
    s.training.week.Mon=['setpieces','setpieces'];setPieceTrainingWeek(s,squadOf(s,s.userClubId));
    for(const key of activeRoutineKeys(r,'throwIn'))expect(r.familiarity!.scores[key]).toBeGreaterThan(50);
    const lm=startUserMatch(s)!;const user=lm.home.user?0:1,team=lm.home.user?lm.home:lm.away;
    const preferred=team.xi.find((id,i)=>i!==0&&!!id)!;
    expect(setPieceTaker(lm,team,'fk',undefined,preferred)?.id).toBe(preferred);
    expect(setPieceTaker(lm,team,'fk',undefined,'unavailable')?.id).toBe(setPieceTaker(lm,team,'fk')?.id);
    runToEnd(lm);
    const outcomes=lm.analysis?.setPieceOutcomes?.filter(o=>o.kind==='free kick'||o.kind==='throw-in')??[];
    expect(outcomes.length).toBeGreaterThan(0);
    for(const o of outcomes){
      if(o.side!==user&&o.kind==='throw-in')continue;
      expect(o.restartSide==='left'||o.restartSide==='right').toBe(true);
      const kind=o.kind==='free kick'?(o.side===user?'fk':'fkDefence'):'throwIn';
      expect(o.side===user?o.attackKey:o.defenceKey).toBe(routineKey(restartRoutineForSide(r,kind,o.restartSide)! ,kind));
    }
  });
});
