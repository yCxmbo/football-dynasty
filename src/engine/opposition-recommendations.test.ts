import {describe,expect,it} from 'vitest';
import {recommendAdjustments,combinedAdjustments,type RecommendationInput} from './opposition-recommendations';
import {oppositionIdentity} from './opposition-identity';
import {DEFAULT_INSTRUCTIONS} from './instructions';
import type {CapabilityId,CapabilityComparison} from './opposition-capabilities';
const cap=(id:CapabilityId,ours:number,theirs:number):CapabilityComparison=>({id,label:id,ours,theirs,edge:ours-theirs,ourSample:3,theirSample:3});
const report=(opening:Partial<typeof DEFAULT_INSTRUCTIONS>={}):RecommendationInput=>({capabilities:[cap('transition',15,12),cap('endurance',15,12),cap('resistance',10,15),cap('width',15,12)],playerThreats:[],edges:{attack:0,midfield:0,defence:0},suggested:'4-3-3',tacticalIdentity:{...oppositionIdentity('test',undefined,'4-3-3',[],[]),opening:{...DEFAULT_INSTRUCTIONS,...opening}}});
describe('opposition tactical recommendations',()=>{
  it('recommends direct passing against aggressive pressure',()=>{
    const items=recommendAdjustments(report({press:'high'}));
    expect(combinedAdjustments(items).passing).toBe('direct');
  });
  it('exploits a high line and narrow shape when squad attributes support it',()=>{
    const plan=combinedAdjustments(recommendAdjustments(report({line:'high',width:'narrow'})));
    expect(plan.onWin).toBe('counter');expect(plan.width).toBe('wide');expect(plan.approach).toBe('flanks');
  });
  it('prioritizes defensive cover when the opposition has a major advantage',()=>{
    const r=report({onWin:'counter'});r.edges.defence=-10;
    const plan=combinedAdjustments(recommendAdjustments(r));
    expect(plan.mentality).toBe('cautious');expect(plan.line).toBe('deep');expect(plan.onLoss).toBe('regroup');
  });
  it('preserves higher priority settings when combining conflicts',()=>{
    expect(combinedAdjustments([{label:'first',reason:'',change:{tempo:'normal'}},{label:'second',reason:'',change:{tempo:'fast',passing:'direct'}}])).toEqual({tempo:'normal',passing:'direct'});
  });
});
