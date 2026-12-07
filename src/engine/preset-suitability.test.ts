import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { assessPreset, recommendPresets } from './preset-suitability';
import { STYLE_PRESETS } from './tactics';
const game=()=>newGame({seed:91,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('preset recommendations',()=>{
  it('ranks every preset deterministically with bounded scores',()=>{
    const s=game(), squad=squadOf(s,s.userClubId);
    const ranked=recommendPresets(s,squad);
    expect(ranked).toHaveLength(STYLE_PRESETS.length);
    expect(ranked.every((a,i)=>a.score>=0&&a.score<=100&&(!i||ranked[i-1].score>=a.score))).toBe(true);
    expect(recommendPresets(s,squad)).toEqual(ranked);
  });
  it('excludes injured players and penalizes empty squads',()=>{
    const s=game(), squad=squadOf(s,s.userClubId);
    const p=STYLE_PRESETS.find(x=>x.id==='balanced')!;
    const before=assessPreset(s,squad,p);
    for(const x of squad)x.injuredFor=2;
    const after=assessPreset(s,squad,p);
    expect(after.xi.every(x=>!x)).toBe(true);
    expect(after.score).toBeLessThan(before.score);
    expect(after.position).toBe(0);
  });
  it('penalizes fatigue and low condition for the same pressing preset',()=>{
    const s=game(), squad=squadOf(s,s.userClubId);
    const p=STYLE_PRESETS.find(x=>x.id==='gegenpress')!;
    const before=assessPreset(s,squad,p);
    for(const x of squad){x.condition=40;x.trainingFatigue=90;}
    expect(assessPreset(s,squad,p).readiness).toBeLessThan(before.readiness);
  });
});
