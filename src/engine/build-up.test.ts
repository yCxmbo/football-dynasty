import {describe,expect,it} from 'vitest';
import {advancedRouteEffects,hasAdvancedRoutes,routeOutlets,routeReadiness} from './build-up';
import {DEFAULT_INSTRUCTIONS,withDefaults} from './instructions';
import {BUILTIN_FORMATIONS,shapeMap,layoutOf,slotsOf,createCustomFormation} from './match';
const strong=Object.fromEntries(['Passing','First Touch','Composure','Decisions','Strength','Heading','Off the Ball','Kicking','Pace','Acceleration','Positioning','Teamwork','Anticipation','Tackling'].map(k=>[k,18]));
const xi=Array.from({length:11},()=>({attrs:strong,condition:100}));
const f={formation:'4-2-3-1' as const},a=routeOutlets(f,'attack',xi),d=routeOutlets(f,'defence',xi);
describe('advanced build-up and transition routes',()=>{
  it('keeps older and default tactics exactly neutral',()=>{
    const neutral={mid:1,atk:1,def:1,pass:0,oppMid:1};
    expect(hasAdvancedRoutes(DEFAULT_INSTRUCTIONS)).toBe(false);
    expect(advancedRouteEffects(undefined,{press:'high'},a,d)).toEqual(neutral);
    expect(advancedRouteEffects(withDefaults({passing:'short'}),{press:'high'},a,d)).toEqual(neutral);
  });
  it('uses actual phase shapes and preserves occupied player positions',()=>{
    const s={...f,attFormation:'3-4-3' as const,defFormation:'5-4-1' as const};
    const partial=xi.map((p,i)=>i===5?undefined:p);
    for(const phase of ['attack','defence'] as const){
      const shape=phase==='attack'?s.attFormation:s.defFormation;
      const result=routeOutlets(s,phase,partial),j=shapeMap(s.formation,shape)[5];
      expect(result.length).toBe(10);
      expect(result.some(p=>p.x===layoutOf(shape)[j][0]&&p.y===layoutOf(shape)[j][1])).toBe(false);
    }
  });
  it('rewards technically strong and fresh central outlets rather than a missing lane',()=>{
    const i={buildUpRoute:'central' as const},o={press:'high' as const};
    const strongResult=advancedRouteEffects(i,o,a,d,1.2);
    const weak=a.map(p=>({...p,attrs:{Passing:4,'First Touch':4,Composure:4,Decisions:4},condition:55}));
    expect(strongResult.mid).toBeGreaterThan(advancedRouteEffects(i,o,weak,d,1.2).mid);
    expect(strongResult.mid).toBeGreaterThan(advancedRouteEffects(i,o,[],d,1.2).mid);
  });
  it('requires a goalkeeper and suitable distribution target',()=>{
    const i={distributionTarget:'centre-backs' as const,distribution:'short' as const};
    expect(routeReadiness(i,a,d).distribution.length).toBe(2);
    expect(advancedRouteEffects(i,{},a,d).mid).toBeGreaterThan(advancedRouteEffects(i,{},a.filter(p=>p.slot!=='GK'),d).mid);
    expect(advancedRouteEffects(i,{},a,d).mid).toBeGreaterThan(advancedRouteEffects(i,{},a.filter(p=>p.slot!=='CB'),d).mid);
  });
  it('activates specific counterattack routes only with counterattacking enabled',()=>{
    expect(advancedRouteEffects({counterRoute:'wide',onWin:'hold'},{line:'high'},a,d)).toEqual({atk:1,mid:1,def:1,pass:0,oppMid:1});
    const i={counterRoute:'wide' as const,onWin:'counter' as const};
    expect(advancedRouteEffects(i,{line:'high'},a,d).atk).toBeGreaterThan(advancedRouteEffects(i,{line:'deep'},a,d).atk);
    expect(advancedRouteEffects(i,{line:'high'},a,d).atk).toBeGreaterThan(advancedRouteEffects(i,{line:'high'},[],d).atk);
  });
  it('makes compact blocks vulnerable to flank play and layers dependent on screens',()=>{
    expect(advancedRouteEffects({blockStructure:'compact'},{approach:'middle'},a,d).def).toBeGreaterThan(advancedRouteEffects({blockStructure:'compact'},{approach:'flanks'},a,d).def);
    expect(advancedRouteEffects({blockStructure:'layered'},{},a,d).def).toBeGreaterThan(advancedRouteEffects({blockStructure:'layered'},{},a,d.filter(p=>p.slot!=='DM')).def);
  });
  it('bounds combined effects for every built-in and custom formation',()=>{
    const custom=createCustomFormation('Asymmetric',slotsOf('4-2-3-1'),layoutOf('4-2-3-1'))!;
    expect(custom).toBeTruthy();
    for(const formation of [...BUILTIN_FORMATIONS,custom]){
      const p=routeOutlets({formation},'attack',xi);
      const e=advancedRouteEffects({buildUpRoute:'direct',distributionTarget:'forward',counterRoute:'wide',onWin:'counter',blockStructure:'compact'},{line:'high',press:'high'},p,p,1.35);
      expect(e.mid).toBeGreaterThanOrEqual(.97);expect(e.mid).toBeLessThanOrEqual(1.03);
      expect(e.atk).toBeGreaterThanOrEqual(.975);expect(e.atk).toBeLessThanOrEqual(1.025);
      expect(e.def).toBeGreaterThanOrEqual(.975);expect(e.def).toBeLessThanOrEqual(1.025);
    }
  });
});
