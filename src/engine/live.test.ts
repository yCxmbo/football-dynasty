import { describe, expect, it } from 'vitest';
import { nextUserFixture, newGame, playMatchday, squadOf, startUserMatch, userFixture, userLineup } from './game';
import {saveActive,setTacticAutomation,tacticsOf} from './tactics';
import { changePhaseShape,changeTactic,setLiveAutomation,setLiveInstructions,MAX_SUBS, openPlayConversion, penaltyConversion, setPieceConversion, runToEnd, substitute, tick, toResult } from './live';
import type { GameState } from './types';

const game = () => newGame({ seed: 77, userClubId: 'ash', managerName: 'Test', currency: 'EUR' });
const toUserMatch = (s: GameState) => { while (!userFixture(s)) playMatchday(s); };

describe('live match', () => {
  it('carries conditional plans into the match, applies score-relative changes and respects manual controls',()=>{
    const s=game();toUserMatch(s);
    saveActive(s,{attFormation:'4-3-3',defFormation:'4-4-1-1'});
    setTacticAutomation(s,{enabled:true,rules:[{after:10,score:'trailing',context:'any',action:'custom',change:{mentality:'attacking',press:'low'},phases:{attack:{formation:'3-4-3',roles:[{slot:0,role:'sk',duty:'S'}]},defence:{formation:'5-4-1'}}}]});
    const lm=startUserMatch(s)!,key=lm.home.user?'home':'away',other=key==='home'?'away':'home',si=key==='home'?0:1;
    const baseline={...lm[key].instr!};lm.minute=9;lm.score[1-si]=1;tick(lm);
    expect(lm[key].instr?.mentality).toBe('attacking');expect(lm[key].instr?.press).toBe('low');
    expect(lm[key].attFormation??lm[key].formation).toBe('3-4-3');expect(lm[key].defFormation??lm[key].formation).toBe('5-4-1');
    expect(lm[key].attRoles?.[0]).toEqual({role:'sk',duty:'S'});
    expect(lm.analysis?.automationPeriods?.[si]).toHaveLength(1);
    expect(lm.analysis?.tacticalPeriods?.[si]).toHaveLength(1);
    expect(lm.analysis?.tacticalPeriods?.[si][0]).toMatchObject({from:10,to:10,attack:'3-4-3',defence:'5-4-1'});
    expect(lm.analysis?.tacticalPeriods?.[1-si]).toEqual([]);
    expect(lm.analysis?.automationPeriods?.[si][0]).toMatchObject({from:10,to:10,rule:0,action:'custom',change:{mentality:'attacking',press:'low'}});
    expect(lm[other].automation).toBeUndefined();
    const xi=[...lm[key].xi];setLiveAutomation(lm,key,false);expect(lm[key].instr).toEqual(baseline);
    expect(lm[key].attFormation??lm[key].formation).toBe('4-3-3');expect(lm[key].defFormation??lm[key].formation).toBe('4-4-1-1');expect(lm[key].xi).toEqual(xi);
    lm.score[si]=0;lm.score[1-si]=2;setLiveAutomation(lm,key,true);
    expect(lm[key].instr?.mentality).toBe('attacking');
    setLiveInstructions(lm,key,{tempo:'slow'});tick(lm);
    expect(lm[key].automation?.enabled).toBe(false);
    expect(lm[key].instr?.tempo).toBe('slow');
    expect(lm.analysis?.automationPeriods?.[si]).toHaveLength(1);
    expect(toResult(lm,'home','away').result.analysis?.automationPeriods?.[si][0].from).toBe(10);
    expect(tacticsOf(s).slots[tacticsOf(s).active].automation?.enabled).toBe(true);
    setLiveAutomation(lm,key,true);changePhaseShape(lm,key,'defence','4-2-4');
    expect(lm[key].automation?.enabled).toBe(false);expect(lm[key].defFormation??lm[key].formation).toBe('4-2-4');
    changeTactic(lm,key,{...tacticsOf(s).slots[1],automation:undefined});
    expect(lm[key].automation).toBeUndefined();
  });

  it('switches the base formation without losing current players, and restores their mapped slots after pause',()=>{
    const s=game();toUserMatch(s);const base=s.formation, target=base==='4-2-4'?'5-4-1':'4-2-4';
    setTacticAutomation(s,{enabled:true,rules:[{after:0,score:'trailing',context:'any',action:'custom',phases:{base:{formation:target,roles:[{slot:0,role:'sk',duty:'S'}]}}}]});
    const lm=startUserMatch(s)!,key=lm.home.user?'home':'away',si=key==='home'?0:1;
    const initial=[...lm[key].xi],baseRoles=structuredClone(lm[key].roles);
    // Activate through the public controls at the same match minute, without stochastic match events.
    setLiveAutomation(lm,key,false);lm.score[1-si]=1;setLiveAutomation(lm,key,true);
    expect(lm[key].formation).toBe(target);expect(lm[key].roles?.[0]).toEqual({role:'sk',duty:'S'});
    expect(lm[key].xi.filter(Boolean).sort()).toEqual(initial.filter(Boolean).sort());
    const off=lm[key].xi.find(id=>id&&lm.players[id].pos!=='GK')!;
    const on=lm[key].bench.find(id=>!lm.perf[id])!;
    expect(substitute(lm,key,off,on)).toBeNull();
    const sent=lm[key].xi.find(id=>id&&id!==on&&lm.players[id].pos!=='GK')!;
    lm[key].xi[lm[key].xi.indexOf(sent)]=null;lm.perf[sent].card='red';lm.perf[sent].offAt=lm.minute;
    const restored=JSON.parse(JSON.stringify(lm)) as typeof lm;
    setLiveAutomation(restored,key,false);
    expect(restored[key].formation).toBe(base);expect(restored[key].roles).toEqual(baseRoles);
    expect(restored[key].xi).toEqual(initial.map(id=>id===off?on:id===sent?null:id));
    expect(restored[key].subsUsed).toBe(1);expect(restored.perf[sent].card).toBe('red');
  });

  it('a substitution swaps the player, counts, and shows up in the stored result', () => {
    const s = game();
    toUserMatch(s);
    const f = userFixture(s)!;
    const lm = startUserMatch(s)!;
    const key = f.homeId === s.userClubId ? 'home' : 'away';
    for (let i = 0; i < 60; i++) tick(lm);
    const off = lm[key].xi.find((id) => id && lm.players[id].pos !== 'GK')!;
    const on = lm[key].bench.find((id) => !lm.perf[id])!;
    expect(substitute(lm, key, off, on)).toBeNull();
    expect(lm[key].xi).toContain(on);
    expect(lm[key].xi).not.toContain(off);
    expect(lm[key].subsUsed).toBeGreaterThanOrEqual(1);
    expect(substitute(lm, key, off, on)).not.toBeNull(); // can't bring off a player who already left
    playMatchday(s, { fixtureId: f.id, lm });
    const mine = key === 'home' ? s.fixtures.find((x) => x.id === f.id)!.result!.ratings.home : s.fixtures.find((x) => x.id === f.id)!.result!.ratings.away;
    expect(mine.find((r) => r.playerId === off)!.subbedOff).toBe(60);
    expect(mine.find((r) => r.playerId === on)!.subbedOn).toBe(60);
  });

  it('allows at most five substitutions', () => {
    const s = game(); toUserMatch(s);
    const lm = startUserMatch(s)!;
    const key = userFixture(s)!.homeId === s.userClubId ? 'home' : 'away';
    tick(lm);
    let made = 0;
    for (const on of lm[key].bench) {
      const off = lm[key].xi.find((id) => id && lm.players[id].pos !== 'GK' && lm.perf[id].onAt === 0);
      if (!off) break;
      if (substitute(lm, key, off, on) === null) made++;
    }
    expect(made).toBe(MAX_SUBS);
  });

  it('players tire during a match and recover between matches', () => {
    const s = game(); toUserMatch(s);
    const lm = startUserMatch(s)!;
    runToEnd(lm);
    const { conditions } = toResult(lm, 'h', 'a');
    const after = Object.values(conditions);
    expect(Math.min(...after)).toBeLessThan(80);
    const f = userFixture(s)!;
    playMatchday(s, { fixtureId: f.id, lm });
    const starter = userLineup(s)[3];
    const c1 = s.players[starter].condition ?? 100;
    // a week later they have recovered more than after three days
    expect(c1).toBeGreaterThan(Math.min(...after));
  });

  it('auto-rotation replaces a starter who is very tired', () => {
    const s = game();
    const xi = userLineup(s);
    s.lineup = xi;
    // a starter with a fresh first-team player in the same position on the bench
    const bench = squadOf(s, 'ash').filter((p) => p.squad === 'First team' && !xi.includes(p.id));
    const tired = xi.map((id) => s.players[id]).find((p) => p.pos !== 'GK' && bench.some((b) => b.pos === p.pos))!;
    tired.condition = 50;
    expect(userLineup(s)).not.toContain(tired.id);
    expect(s.lineup).toContain(tired.id); // the chosen XI is kept; the rest is only for this match
    s.autoRotate = false;
    expect(userLineup(s)).toContain(tired.id);
  });


  
  it('AI substitutions target tired or underperforming outfield players and respect the five-sub limit', () => {
    const s = game(); toUserMatch(s);
    const lm = startUserMatch(s)!;
    const key = lm.home.user ? 'away' : 'home';
    expect(lm[key].user).toBe(false);
    // Give the AI a clear reason to refresh two outfield positions at the 60-minute window.
    for (const id of lm[key].xi) {
      if (!id || lm.players[id].pos === 'GK') continue;
      lm.players[id].condition = 35;
      // Make the starters clearly below the available fresh replacements.
      lm.players[id].ability = 50;
    }
    for (const id of lm[key].bench) {
      lm.players[id].condition = 100;
      lm.players[id].ability = 99;
    }
    // Jump to the first legal AI window and execute that minute, avoiding unrelated match randomness.
    lm.minute = 59;
    tick(lm);
    expect(lm[key].subsUsed).toBeGreaterThan(0);
    expect(lm[key].subsUsed).toBeLessThanOrEqual(MAX_SUBS);
    expect(lm[key].xi.filter(Boolean)).toHaveLength(11);
  });

  it('AI uses its five substitutions across the 60, 70 and 80-minute windows', () => {
    const s = game(); toUserMatch(s);
    const lm = startUserMatch(s)!;
    const key = lm.home.user ? 'away' : 'home';
    const ai = lm[key];
    expect(ai.user).toBe(false);
    expect(ai.bench.length).toBeGreaterThanOrEqual(5);

    const makeNeedForChanges = () => {
      for (const id of ai.xi) {
        if (!id || lm.players[id].pos === 'GK') continue;
        lm.players[id].condition = 20;
        lm.players[id].ability = 40;
      }
      for (const id of ai.bench) {
        if (lm.perf[id]) continue;
        lm.players[id].condition = 100;
        lm.players[id].ability = 99;
      }
    };

    makeNeedForChanges();
    lm.minute = 58;
    tick(lm);
    expect(ai.subsUsed).toBe(0); // no early changes before the first window

    tick(lm);
    expect(ai.subsUsed).toBe(2); // double change at 60'

    makeNeedForChanges();
    lm.minute = 69;
    tick(lm);
    expect(ai.subsUsed).toBe(4); // another double change at 70'

    makeNeedForChanges();
    lm.minute = 79;
    tick(lm);
    expect(ai.subsUsed).toBe(MAX_SUBS); // final change at 80', never exceeding five
  });

  it('a whole season still plays without errors and every squad member has a condition', () => {
    const s = game();
    for (let i = 0; i < 20; i++) playMatchday(s);
    expect(nextUserFixture(s)).toBeTruthy();
    expect(squadOf(s, 'ash').every((p) => (p.condition ?? 100) >= 20)).toBe(true);
  });
});

describe('open-play shot conversion', () => {
  it('preserves baseline conversion for average attributes', () => {
    expect(openPlayConversion(0.15, 10, 10, 10, 10)).toBeCloseTo(0.15);
  });
  it('rewards finishing and composure independently', () => {
    expect(openPlayConversion(0.15, 20, 10, 10, 10)).toBeGreaterThan(openPlayConversion(0.15, 1, 10, 10, 10));
    expect(openPlayConversion(0.15, 10, 20, 10, 10)).toBeGreaterThan(openPlayConversion(0.15, 10, 1, 10, 10));
  });
  it('rewards goalkeeper reflexes and one-on-one ability', () => {
    expect(openPlayConversion(0.15, 10, 10, 20, 10)).toBeLessThan(openPlayConversion(0.15, 10, 10, 1, 10));
    expect(openPlayConversion(0.15, 10, 10, 10, 20)).toBeLessThan(openPlayConversion(0.15, 10, 10, 10, 1));
  });
  it('keeps conversion within defined bounds', () => {
    expect(openPlayConversion(0.001, 1, 1, 20, 20)).toBe(0.025);
    expect(openPlayConversion(1, 20, 20, 1, 1)).toBe(0.65);
  });
  it('keeps shots, shots on target and goals consistent across a complete match', () => {
    const s = game(); toUserMatch(s);
    const lm = startUserMatch(s)!;
    runToEnd(lm);
    for (const i of [0, 1] as const) {
      expect(lm.stats.shots[i]).toBeGreaterThanOrEqual(lm.stats.onTarget[i]);
      expect(lm.stats.onTarget[i]).toBeGreaterThanOrEqual(lm.score[i]);
      expect(lm.stats.xg[i]).toBeGreaterThanOrEqual(0);
      const states=Object.values(lm.scoreStates?.[i]??{});
      expect(states.reduce((sum,v)=>sum+v.minutes,0)).toBe(lm.minute);
      expect(states.reduce((sum,v)=>sum+v.gf,0)).toBe(lm.score[i]);
      expect(states.reduce((sum,v)=>sum+v.xg,0)).toBeCloseTo(lm.stats.xg[i]);
    }
  });
});

describe('set-piece conversion', () => {
  it('keeps neutral penalty and delivery conversion unchanged', () => {
    expect(penaltyConversion(0.76, 10, 10)).toBeCloseTo(0.76);
    expect(setPieceConversion(0.03, 10, 10, 10)).toBeCloseTo(0.03);
  });
  it('gives skilled goalkeepers a penalty-saving advantage', () => {
    expect(penaltyConversion(0.76, 20, 20)).toBeLessThan(penaltyConversion(0.76, 1, 1));
  });
  it('rewards execution and composure for set-piece recipients', () => {
    expect(setPieceConversion(0.03, 20, 10, 10)).toBeGreaterThan(setPieceConversion(0.03, 1, 10, 10));
    expect(setPieceConversion(0.03, 10, 20, 10)).toBeGreaterThan(setPieceConversion(0.03, 10, 1, 10));
    expect(setPieceConversion(0.03, 10, 10, 20)).toBeLessThan(setPieceConversion(0.03, 10, 10, 1));
  });
  it('bounds conversion probabilities', () => {
    expect(penaltyConversion(0.1, 20, 20)).toBe(0.5);
    expect(penaltyConversion(1, 1, 1)).toBe(0.95);
    expect(setPieceConversion(0, 20, 20, 1)).toBe(0);
    expect(setPieceConversion(2, 20, 20, 1)).toBe(0.95);
  });
});
