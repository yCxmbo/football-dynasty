import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, startUserMatch, useTactic, userFixture } from './game';
import { changeLivePressing, changeTactic, resetLivePressing, runToEnd } from './live';
import { activePressingPolicy, addTactic, setTacticPressing, tacticsOf } from './tactics';

describe('saved pressing policies',()=>{
  it('copies, saves and switches independent defaults; live overrides take priority until reset',()=>{
    const s=newGame({seed:902,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    setTacticPressing(s,{trap:'left',trigger:'poor-control'});
    expect(addTactic(s,true)).toBe(true);
    setTacticPressing(s,{trap:'right',trigger:'fatigued',commitment:'aggressive'});
    useTactic(s,0);
    expect(activePressingPolicy(s)?.trap).toBe('left');
    const restored=JSON.parse(JSON.stringify(s)) as typeof s;
    const lm=startUserMatch(restored)!;
    const key=lm.home.user?'home':'away';
    expect(lm[key].pressingPlan?.trigger).toBe('poor-control');
    expect(lm[key].pressingOverride).toBe(false);
    changeTactic(lm,key,tacticsOf(restored).slots[3]);
    expect(lm[key].pressingPlan?.trap).toBe('right');
    changeLivePressing(lm,key,{trap:'central'});
    changeTactic(lm,key,tacticsOf(restored).slots[0]);
    expect(lm[key].pressingPlan?.trap).toBe('central');
    resetLivePressing(lm,key);
    expect(lm[key].pressingPlan?.trap).toBe('left');
    expect(lm[key].pressingOverride).toBe(false);
    runToEnd(lm);
    expect(lm.done).toBe(true);
  });
});
