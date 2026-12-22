import {describe,expect,it} from 'vitest';
import {bestLineup,newGame,playMatchday,setTactics,startUserMatch,useTactic,userFixture} from './game';
import {changeTactic,liveTacticalStrength,runToEnd} from './live';
import {fixRoles} from './roles';
import {activeMovementPolicy,addTactic,saveActive,setTacticMovement,tacticsOf} from './tactics';
import {normalizeMovementPolicy} from './positional-movement';

const game=()=>newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
describe('saved positional movement',()=>{
  it('persists optional settings, copies them independently and restores them on tactic switches',()=>{
    const s=game();
    setTactics(s,'4-2-3-1',bestLineup(s,'4-2-3-1'));
    expect(activeMovementPolicy(s)).toBeUndefined();
    setTacticMovement(s,{left:'overlap',restDefence:'secure'});
    expect(activeMovementPolicy(s)).toEqual(normalizeMovementPolicy({left:'overlap',restDefence:'secure'}));
    expect(addTactic(s,true)).toBe(true);
    setTacticMovement(s,{right:'underlap'});
    const restored=JSON.parse(JSON.stringify(s)) as typeof s;
    expect(activeMovementPolicy(restored)?.right).toBe('underlap');
    useTactic(restored,0);
    expect(activeMovementPolicy(restored)?.right).toBe('auto');
    setTacticMovement(restored,null);
    expect(activeMovementPolicy(restored)).toBeUndefined();
    expect(tacticsOf(restored).slots[3].movement?.right).toBe('underlap');
  });
  it('applies the saved policy in a live fixture and clears it when switching to a legacy plan',()=>{
    const s=game();
    while(!userFixture(s))playMatchday(s);
    setTactics(s,'4-2-3-1',bestLineup(s,'4-2-3-1'));
    const roles=fixRoles('4-2-3-1');
    roles[1]={role:'fb',duty:'A'};roles[7]={role:'if',duty:'A'};
    saveActive(s,{roles});
    setTacticMovement(s,{left:'overlap'});
    const lm=startUserMatch(s)!;
    const key=lm.home.user?'home':'away';
    expect(lm[key].movementPolicy?.left).toBe('overlap');
    const hold=structuredClone(lm);
    hold[key].movementPolicy=normalizeMovementPolicy({left:'hold'});
    expect(liveTacticalStrength(lm,key).attack).toBeGreaterThan(liveTacticalStrength(hold,key).attack);
    const t=tacticsOf(s).slots[0];
    changeTactic(lm,key,{...t,movement:undefined});
    expect(lm[key].movementPolicy).toBeUndefined();
    changeTactic(lm,key,t);
    expect(lm[key].movementPolicy?.left).toBe('overlap');
    runToEnd(lm);
    expect(lm.done).toBe(true);
    expect(Number.isFinite(lm.stats.xg[0])).toBe(true);
  });
});
