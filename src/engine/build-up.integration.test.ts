import {describe,expect,it} from 'vitest';
import {bestLineup,newGame,playMatchday,setTactics,startUserMatch,userFixture,useTactic} from './game';
import {saveActive,addTactic,tacticsOf} from './tactics';
import {changeTactic,tick} from './live';

describe('advanced routes in saved tactics and live matches',()=>{
  it('preserves saved route settings and applies them to match passing estimates',()=>{
    const s=newGame({seed:243,userClubId:'ash',managerName:'Test',currency:'EUR'});
    while(!userFixture(s))playMatchday(s);
    setTactics(s,'4-2-3-1',bestLineup(s,'4-2-3-1'));
    saveActive(s,{instr:{distributionTarget:'forward',distribution:'long',buildUpRoute:'central',counterRoute:'wide',blockStructure:'layered'}});
    expect(addTactic(s,true)).toBe(true);
    saveActive(s,{instr:{buildUpRoute:'wide'}});
    useTactic(s,0);
    const restored=JSON.parse(JSON.stringify(s)) as typeof s;
    expect(restored.instructions?.buildUpRoute).toBe('central');
    expect(tacticsOf(restored).slots[3].instr.buildUpRoute).toBe('wide');
    const lm=startUserMatch(restored)!,key=lm.home.user?'home':'away',si=key==='home'?0:1;
    expect(lm[key].instr?.distributionTarget).toBe('forward');
    // Neutralize the build-up route and block on both copies to isolate distribution.
    lm[key].instr={...lm[key].instr!,buildUpRoute:'mixed',counterRoute:'mixed',blockStructure:'balanced'};
    for(const id of lm[key].xi)if(id){
      const p=lm.players[id];
      p.fa={...p.fa,Heading:18,Strength:18,'First Touch':18,Kicking:18,Decisions:18};
    }
    const vanilla=structuredClone(lm);
    vanilla[key].instr={...vanilla[key].instr!,distributionTarget:'mixed'};
    tick(lm);tick(vanilla);
    expect(lm.stats.passAcc[si]).toBeGreaterThan(vanilla.stats.passAcc[si]);
    changeTactic(lm,key,tacticsOf(restored).slots[3]);
    expect(lm[key].instr?.buildUpRoute).toBe('wide');
  });
});
