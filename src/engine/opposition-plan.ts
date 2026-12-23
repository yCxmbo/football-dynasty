import type {GameState,Fixture} from './types';
export type OppInstr='tight'|'close'|'foot'|'exploit';
export type OppositionInstructions=Record<string,OppInstr>;
export const OPP_INSTRUCTION_LIMIT=2;
export const MAX_OPPONENT_PLANS=32;
export const OPP_INSTR_IDS:OppInstr[]=['tight','close','foot','exploit'];
export interface SavedOppositionPlan {targets:OppositionInstructions}
export function normalizeOppositionInstructions(raw:unknown,eligible:ReadonlySet<string>):OppositionInstructions{
  const out:OppositionInstructions={};
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
  for(const [id,value] of Object.entries(raw)){
    if(eligible.has(id)&&OPP_INSTR_IDS.includes(value as OppInstr)){out[id]=value as OppInstr;if(Object.keys(out).length>=OPP_INSTRUCTION_LIMIT)break;}
  }
  return out;
}
function opponent(s:GameState,f:Fixture):string|undefined{
  if(f.result||f.comp==='friendly'||(f.homeId!==s.userClubId&&f.awayId!==s.userClubId))return;
  return f.homeId===s.userClubId?f.awayId:f.homeId;
}
function roster(s:GameState,opp:string):Set<string>{
  return new Set(Object.values(s.players).filter(p=>p.clubId===opp&&p.pos!=='GK').map(p=>p.id));
}
export function fixtureOppositionInstructions(s:GameState,f:Fixture):OppositionInstructions{
  const opp=opponent(s,f),prep=s.matchPrep?.fixtureId===f.id?s.matchPrep:undefined;
  if(!opp||!prep)return {};
  const targets=normalizeOppositionInstructions(prep.oppositionInstructions,roster(s,opp));
  // Old single marking selections appear in the new editor; they retain their existing engine path
  // until a manager explicitly edits or recalls the new plan.
  if(prep.mark&&roster(s,opp).has(prep.mark)&&!targets[prep.mark]){
    return normalizeOppositionInstructions({[prep.mark]:'tight',...targets},roster(s,opp));
  }
  return targets;
}
function writeFixture(s:GameState,f:Fixture,targets:OppositionInstructions){
  const prep:NonNullable<GameState['matchPrep']>=s.matchPrep?.fixtureId===f.id?{...s.matchPrep}:{fixtureId:f.id};
  delete prep.mark;
  prep.oppositionInstructions=targets;s.matchPrep=prep;
}
export function setFixtureOppInstruction(s:GameState,f:Fixture,id:string,mode:OppInstr|null):boolean{
  const opp=opponent(s,f);if(!opp||!roster(s,opp).has(id)||(mode!==null&&!OPP_INSTR_IDS.includes(mode)))return false;
  const targets=fixtureOppositionInstructions(s,f);
  if(mode&&!targets[id]&&Object.keys(targets).length>=OPP_INSTRUCTION_LIMIT)return false;
  if(mode)targets[id]=mode;else delete targets[id];
  writeFixture(s,f,targets);return true;
}
export function clearFixtureOppInstructions(s:GameState,f:Fixture):boolean{
  if(!opponent(s,f))return false;writeFixture(s,f,{});return true;
}
export function savedOpponentPlan(s:GameState,f:Fixture):SavedOppositionPlan|undefined{
  const opp=opponent(s,f);return opp?s.oppositionPlans?.[s.userClubId]?.[opp]:undefined;
}
export function canSaveOpponentPlan(s:GameState,f:Fixture):boolean{
  const opp=opponent(s,f),plans=s.oppositionPlans?.[s.userClubId]??{};
  return !!opp&&!!Object.keys(fixtureOppositionInstructions(s,f)).length&&(!!plans[opp]||Object.keys(plans).length<MAX_OPPONENT_PLANS);
}
export function saveOpponentPlan(s:GameState,f:Fixture):boolean{
  const opp=opponent(s,f);if(!opp||!canSaveOpponentPlan(s,f))return false;
  const plans=s.oppositionPlans?.[s.userClubId]??{};
  s.oppositionPlans={...s.oppositionPlans,[s.userClubId]:{...plans,[opp]:{targets:fixtureOppositionInstructions(s,f)}}};return true;
}
export function loadOpponentPlan(s:GameState,f:Fixture):boolean{
  const opp=opponent(s,f),saved=savedOpponentPlan(s,f);if(!opp||!saved)return false;
  writeFixture(s,f,normalizeOppositionInstructions(saved.targets,roster(s,opp)));return true;
}
export function deleteOpponentPlan(s:GameState,f:Fixture):boolean{
  const opp=opponent(s,f),plans=s.oppositionPlans?.[s.userClubId];if(!opp||!plans?.[opp])return false;
  const next={...plans};delete next[opp];s.oppositionPlans={...s.oppositionPlans,[s.userClubId]:next};return true;
}

type Attrs=Record<string,number|undefined>;
export interface OppTarget {id:string;slot:string;defSlot?:string;attrs:Attrs;condition:number}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));
const quality=(p:OppTarget,keys:string[])=>keys.reduce((n,k)=>n+clamp(p.attrs[k]??10,1,20),0)/keys.length;
export function oppositionScorerFactor(mode:OppInstr|undefined,attrs:Attrs):number{
  if(mode==='tight')return .55;
  if(mode==='close')return .75;
  // No preferred-foot data yet: technical security is a bounded proxy, not left/right foot physics.
  if(mode==='foot')return clamp(.88+((attrs.Technique??10)-10)*.006,.82,.94);
  return 1;
}
export function oppositionInstructionEffects(targets:OppositionInstructions|undefined,opponents:readonly OppTarget[],capacity:number){
  let ownAttack=1,ownDefence=1,oppMid=1,oppPass=0,fatigue=1,fouls=1,active=0;
  if(!targets)return {ownAttack,ownDefence,oppMid,oppPass,fatigue,fouls,active};
  const cap=clamp(capacity,.4,1.25);
  for(const p of opponents){
    if(p.slot==='GK')continue;
    const mode=targets[p.id];if(!OPP_INSTR_IDS.includes(mode))continue;
    active++;
    if(mode==='tight'){ownAttack*=.995;ownDefence*=.997;}
    if(mode==='close'){
      const resistance=quality(p,['First Touch','Composure','Decisions','Passing']);
      const pressure=clamp((1+(10-resistance)*.055+Math.max(0,80-p.condition)*.004)*cap,.35,1.6);
      oppMid*=1-.012*pressure;oppPass-=.8*pressure;fatigue*=1.025;fouls*=1.08;
    }
    if(mode==='foot'){
      const security=quality(p,['Technique','First Touch','Composure']);
      oppPass-=clamp((20-security)*.045,.05,.85);
    }
    if(mode==='exploit'&&['CB','LB','RB','LWB','RWB','DM'].includes(p.defSlot??p.slot)){
      const defending=quality(p,['Marking','Tackling','Positioning','Decisions']);
      ownAttack*=clamp(1+(12-defending)*.003,.98,1.03);
      ownDefence*=.995; // committing towards that matchup opens other areas
    }
  }
  return {ownAttack,ownDefence,oppMid,oppPass,fatigue,fouls,active};
}
