import {isFormation,shapeMap,slotsOf,type Formation} from './match';
import {fixRoles,ROLE_BY_ID,type Duty,type SlotRole} from './roles';
import {phaseFormation,phaseRolePlan,type PhaseRoleSource,type RolePhase,type PhaseRolePlan} from './phase-roles';
import {INSTRUCTION_OPTIONS,withDefaults,type Instructions} from './instructions';

export const MAX_AUTOMATION_RULES=3;
export const AUTOMATION_SCORES=[{value:'any',label:'Any score'},{value:'leading',label:'Leading'},{value:'drawing',label:'Drawing'},{value:'trailing',label:'Trailing'}] as const;
export const AUTOMATION_CONTEXTS=[{value:'any',label:'Any match situation'},{value:'tired',label:'Average outfield condition below 70%'},{value:'high-press',label:'Opponent pressing high'},{value:'high-line',label:'Opponent using a high line'},{value:'outnumbered',label:'Fewer players on the pitch'}] as const;
export const AUTOMATION_ACTIONS=[
  {value:'protect',label:'Protect the lead',desc:'Drop deeper, regroup and manage the clock.',change:{mentality:'defensive',block:'low',line:'deep',press:'low',tempo:'slow',onLoss:'regroup',timeWasting:'slow'}},
  {value:'chase',label:'Chase a goal',desc:'Attack with urgency and accept greater exposure.',change:{mentality:'attacking',tempo:'fast',onLoss:'counterpress',press:'high',timeWasting:'urgent'}},
  {value:'conserve',label:'Conserve energy',desc:'Reduce pressing and slow the tempo.',change:{press:'low',tempo:'slow',onLoss:'regroup',tackling:'stay'}},
  {value:'bypass',label:'Bypass their press',desc:'Use direct progression and advanced outlets.',change:{passing:'direct',distribution:'long',distributionTarget:'forward',buildUpRoute:'direct'}},
  {value:'counter',label:'Attack behind the line',desc:'Counter quickly with direct passing and forward runners.',change:{onWin:'counter',tempo:'fast',passing:'direct',counterRoute:'central'}},
  {value:'custom',label:'Custom response',desc:'Override only the team instructions you choose.',change:{}},
] as const satisfies readonly {value:string;label:string;desc:string;change:Partial<Instructions>}[];
export type AutomationScore=typeof AUTOMATION_SCORES[number]['value'];
export type AutomationContext=typeof AUTOMATION_CONTEXTS[number]['value'];
export type AutomationAction=typeof AUTOMATION_ACTIONS[number]['value'];
export interface AutomationPhaseOverride {formation:Formation;roles?:Array<{slot:number;role:string;duty:Duty}>}
export interface AutomationPhases {base?:AutomationPhaseOverride;attack?:AutomationPhaseOverride;defence?:AutomationPhaseOverride}
export interface AutomationPhaseBase extends PhaseRolePlan {baseFormation?:Formation;baseRoles?:SlotRole[];attFormation?:Formation;defFormation?:Formation}
export interface AutomationRule {after:number;score:AutomationScore;context:AutomationContext;action:AutomationAction;change?:Partial<Instructions>;phases?:AutomationPhases}
export interface AutomationPlan {enabled:boolean;rules:AutomationRule[]}
export interface AutomationSituation {minute:number;goalDiff:number;condition:number;opponentPress?:Instructions['press'];opponentLine?:Instructions['line'];players:number;opponentPlayers:number}
export interface LiveAutomation {plan:AutomationPlan;base:Instructions;enabled:boolean;active:number|null;since?:number;phaseBase?:AutomationPhaseBase}
export const DEFAULT_AUTOMATION_RULE:AutomationRule={after:70,score:'leading',context:'any',action:'protect'};
const record=(v:unknown):v is Record<string,unknown>=>!!v&&typeof v==='object'&&!Array.isArray(v);
/** Validate against the same catalogue that drives the tactical instruction editor. */
export function normalizeAutomationChange(raw:unknown):Partial<Instructions>|undefined{
  if(!record(raw))return;
  const out:Partial<Instructions>={};
  for(const [key,value] of Object.entries(raw)){
    const option=INSTRUCTION_OPTIONS.find(o=>o.key===key);
    if(!option||!option.options.some(o=>o.value===value))return;
    Object.assign(out,{[key]:value});
  }
  return out;
}
export function automationResponse(rule:AutomationRule):Partial<Instructions>{
  return rule.action==='custom'?{...rule.change}:{...AUTOMATION_ACTIONS.find(a=>a.value===rule.action)?.change};
}
function normalizePhase(raw:unknown):AutomationPhaseOverride|undefined{
  if(!record(raw)||typeof raw.formation!=='string'||raw.formation.length>2048||!isFormation(raw.formation))return;
  const formation=raw.formation,slots=slotsOf(formation),roles:NonNullable<AutomationPhaseOverride['roles']>=[];
  if(raw.roles!==undefined){
    if(!Array.isArray(raw.roles)||raw.roles.length>slots.length)return;
    for(const r of raw.roles){
      if(!record(r)||typeof r.slot!=='number'||!Number.isInteger(r.slot)||r.slot<0||r.slot>=slots.length||roles.some(x=>x.slot===r.slot)||typeof r.role!=='string'||!Object.prototype.hasOwnProperty.call(ROLE_BY_ID,r.role))return;
      const role=ROLE_BY_ID[r.role];
      if(!role.slots.includes(slots[r.slot])||!role.duties.includes(r.duty as Duty))return;
      roles.push({slot:r.slot,role:r.role,duty:r.duty as Duty});
    }
  }
  return {formation,...(roles.length?{roles}:{})};
}
export function normalizeAutomationPhases(raw:unknown):AutomationPhases|undefined{
  if(!record(raw))return;
  const out:AutomationPhases={};
  for(const key of Object.keys(raw)){
    if(key!=='base'&&key!=='attack'&&key!=='defence')return;
    const phase=normalizePhase(raw[key]);if(!phase)return;
    out[key]=phase;
  }
  return out;
}
export function automationFormations(plan?:AutomationPlan):Formation[]{
  return (normalizeAutomation(plan)?.rules??[]).flatMap(r=>[r.phases?.base?.formation,r.phases?.attack?.formation,r.phases?.defence?.formation].filter((v):v is Formation=>!!v));
}
export function snapshotAutomationPhases(s:PhaseRoleSource):AutomationPhaseBase{
  return {baseFormation:s.formation,baseRoles:fixRoles(s.formation,s.roles),attFormation:s.attFormation,defFormation:s.defFormation,attRoles:s.attRoles?structuredClone(s.attRoles):undefined,defRoles:s.defRoles?structuredClone(s.defRoles):undefined};
}
/** A reversible mapping anchored to the original formation. Only currently occupied slots move:
 * substitutions and vacancies carry through every transition, without storing a stale XI. */
export function remapAutomationXi<T>(xi:readonly T[],anchor:Formation,from:Formation,to:Formation):T[]{
  if(from===to)return [...xi];
  const fromMap=shapeMap(anchor,from),toMap=shapeMap(anchor,to),next:T[]=[];
  fromMap.forEach((slot,i)=>{next[toMap[i]]=xi[slot];});
  return next;
}
function mappedRoles(from:Formation,to:Formation,prior:SlotRole[],overrides?:AutomationPhaseOverride['roles']):SlotRole[]{
  const mapped:SlotRole[]=[];
  shapeMap(from,to).forEach((j,i)=>{mapped[j]=prior[i];});
  const next=fixRoles(to,mapped);
  for(const r of overrides??[])next[r.slot]={role:r.role,duty:r.duty};
  return next;
}
/** Map the baseline phase roles to the selected shape, then apply only explicitly chosen roles. */
export function automationPhaseRoles(base:PhaseRoleSource,phase:RolePhase,override:AutomationPhaseOverride):SlotRole[]{
  return mappedRoles(phaseFormation(base,phase),override.formation,phaseRolePlan(base,phase),override.roles);
}
export function resolvedAutomationPhases(source:PhaseRoleSource,baseline:AutomationPhaseBase,rule?:AutomationRule):AutomationPhaseBase{
  // Legacy phase-only runtime saves have no base snapshot, but their base shape never changed.
  const base:PhaseRoleSource={formation:baseline.baseFormation??source.formation,roles:baseline.baseRoles??source.roles,attFormation:baseline.attFormation,defFormation:baseline.defFormation,attRoles:baseline.attRoles,defRoles:baseline.defRoles};
  const out=snapshotAutomationPhases(base),override=rule?.phases?.base;
  const target=override?.formation??base.formation;
  out.baseFormation=target;
  if(override)out.baseRoles=mappedRoles(base.formation,target,fixRoles(base.formation,base.roles),override.roles);
  for(const phase of ['attack','defence'] as const){
    const change=rule?.phases?.[phase],configured=phase==='attack'?base.attFormation:base.defFormation;
    // Explicit baseline phase shapes stay fixed. Phases following the base follow the new base.
    const shape=change?.formation??configured??target;
    const prior=phase==='attack'?base.attRoles:base.defRoles;
    const roles=change?automationPhaseRoles(base,phase,change):prior&&shape!==phaseFormation(base,phase)?mappedRoles(phaseFormation(base,phase),shape,prior):prior?structuredClone(prior):undefined;
    if(phase==='attack'){out.attFormation=shape===target?undefined:shape;out.attRoles=roles;}
    else{out.defFormation=shape===target?undefined:shape;out.defRoles=roles;}
  }
  return out;
}
export function normalizeAutomation(raw:unknown):AutomationPlan|undefined{
  if(!record(raw)||typeof raw.enabled!=='boolean'||!Array.isArray(raw.rules)||raw.rules.length>MAX_AUTOMATION_RULES)return;
  const rules:AutomationRule[]=[];
  for(const r of raw.rules){
    if(!record(r)||typeof r.after!=='number'||!Number.isInteger(r.after)||r.after<0||r.after>90||
      !AUTOMATION_SCORES.some(x=>x.value===r.score)||!AUTOMATION_CONTEXTS.some(x=>x.value===r.context)||!AUTOMATION_ACTIONS.some(x=>x.value===r.action))return;
    const change=r.action==='custom'?normalizeAutomationChange(r.change===undefined?{}:r.change):undefined;
    if(r.action==='custom'&&!change)return;
    if(r.action!=='custom'&&r.change!==undefined)return;
    const phases=r.phases===undefined?undefined:normalizeAutomationPhases(r.phases);
    if(r.phases!==undefined&&!phases)return;
    rules.push({after:r.after,score:r.score as AutomationScore,context:r.context as AutomationContext,action:r.action as AutomationAction,...(change?{change}:{}),...(phases&&Object.keys(phases).length?{phases}:{})});
  }
  return {enabled:raw.enabled,rules};
}
export function matchingAutomationRule(plan:AutomationPlan,s:AutomationSituation):number|null{
  const found=plan.rules.findIndex(r=>s.minute>=r.after&&
    (r.score==='any'||(r.score==='leading'&&s.goalDiff>0)||(r.score==='drawing'&&s.goalDiff===0)||(r.score==='trailing'&&s.goalDiff<0))&&
    (r.context==='any'||(r.context==='tired'&&s.condition<70)||(r.context==='high-press'&&s.opponentPress==='high')||
      (r.context==='high-line'&&s.opponentLine==='high')||(r.context==='outnumbered'&&s.players<s.opponentPlayers)));
  return found<0?null:found;
}
export function createAutomation(raw:unknown,instr?:Instructions,source?:PhaseRoleSource):LiveAutomation|undefined{
  const plan=normalizeAutomation(raw);if(!plan?.rules.length)return;
  return {plan,base:withDefaults(instr),enabled:plan.enabled,active:null,...(source&&plan.rules.some(r=>r.phases)?{phaseBase:snapshotAutomationPhases(source)}:{})};
}
/** Only replace instructions when priority changes. No changes accumulate between rules. */
export function evaluateAutomation(state:LiveAutomation,s:AutomationSituation):Instructions|undefined{
  if(!state.enabled)return;
  const next=matchingAutomationRule(state.plan,s);
  if(next===state.active)return;
  state.active=next;state.since=s.minute;
  return {...state.base,...(next===null?{}:automationResponse(state.plan.rules[next]))};
}
export function pauseAutomation(state:LiveAutomation):Instructions{
  state.enabled=false;state.active=null;delete state.since;return {...state.base};
}
/** A manager's manual edit takes ownership of the current effective settings, including unedited settings. */
export function manualAutomation(state:LiveAutomation,instr:Instructions){
  state.base={...instr};state.enabled=false;state.active=null;delete state.since;
}

/** Consecutive simulated minutes under one rule, with actual observed goals/xG from that interval. */
export interface AutomationPeriod {
  from:number;to:number;rule:number;action:AutomationAction;since:number;change:Partial<Instructions>;phases?:AutomationPhases;
  goalsFor:number;goalsAgainst:number;xgFor:number;xgAgainst:number;
}
export interface AutomationMinuteOutcome {goalsFor:number;goalsAgainst:number;xgFor:number;xgAgainst:number}
export function recordAutomationMinute(periods:AutomationPeriod[],state:LiveAutomation|undefined,minute:number,outcome:AutomationMinuteOutcome){
  if(!state?.enabled||state.active===null)return;
  const rule=state.plan.rules[state.active];if(!rule)return;
  const last=periods[periods.length-1],since=state.since??minute;
  const change=automationResponse(rule);
  if(last&&last.to===minute-1&&last.rule===state.active&&last.since===since&&last.action===rule.action&&JSON.stringify(last.change)===JSON.stringify(change)&&JSON.stringify(last.phases)===JSON.stringify(rule.phases)){
    last.to=minute;last.goalsFor+=outcome.goalsFor;last.goalsAgainst+=outcome.goalsAgainst;last.xgFor+=outcome.xgFor;last.xgAgainst+=outcome.xgAgainst;
  }else periods.push({from:minute,to:minute,rule:state.active,action:rule.action,since,change,...(rule.phases?{phases:structuredClone(rule.phases)}:{}),...outcome});
}
