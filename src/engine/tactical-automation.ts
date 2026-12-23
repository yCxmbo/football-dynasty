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
export interface AutomationRule {after:number;score:AutomationScore;context:AutomationContext;action:AutomationAction;change?:Partial<Instructions>}
export interface AutomationPlan {enabled:boolean;rules:AutomationRule[]}
export interface AutomationSituation {minute:number;goalDiff:number;condition:number;opponentPress?:Instructions['press'];opponentLine?:Instructions['line'];players:number;opponentPlayers:number}
export interface LiveAutomation {plan:AutomationPlan;base:Instructions;enabled:boolean;active:number|null;since?:number}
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
export function normalizeAutomation(raw:unknown):AutomationPlan|undefined{
  if(!record(raw)||typeof raw.enabled!=='boolean'||!Array.isArray(raw.rules)||raw.rules.length>MAX_AUTOMATION_RULES)return;
  const rules:AutomationRule[]=[];
  for(const r of raw.rules){
    if(!record(r)||typeof r.after!=='number'||!Number.isInteger(r.after)||r.after<0||r.after>90||
      !AUTOMATION_SCORES.some(x=>x.value===r.score)||!AUTOMATION_CONTEXTS.some(x=>x.value===r.context)||!AUTOMATION_ACTIONS.some(x=>x.value===r.action))return;
    const change=r.action==='custom'?normalizeAutomationChange(r.change===undefined?{}:r.change):undefined;
    if(r.action==='custom'&&!change)return;
    if(r.action!=='custom'&&r.change!==undefined)return;
    rules.push({after:r.after,score:r.score as AutomationScore,context:r.context as AutomationContext,action:r.action as AutomationAction,...(change?{change}:{})});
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
export function createAutomation(raw:unknown,instr?:Instructions):LiveAutomation|undefined{
  const plan=normalizeAutomation(raw);if(!plan?.rules.length)return;
  return {plan,base:withDefaults(instr),enabled:plan.enabled,active:null};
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
  from:number;to:number;rule:number;action:AutomationAction;since:number;change:Partial<Instructions>;
  goalsFor:number;goalsAgainst:number;xgFor:number;xgAgainst:number;
}
export interface AutomationMinuteOutcome {goalsFor:number;goalsAgainst:number;xgFor:number;xgAgainst:number}
export function recordAutomationMinute(periods:AutomationPeriod[],state:LiveAutomation|undefined,minute:number,outcome:AutomationMinuteOutcome){
  if(!state?.enabled||state.active===null)return;
  const rule=state.plan.rules[state.active];if(!rule)return;
  const last=periods[periods.length-1],since=state.since??minute;
  const change=automationResponse(rule);
  if(last&&last.to===minute-1&&last.rule===state.active&&last.since===since&&last.action===rule.action&&JSON.stringify(last.change)===JSON.stringify(change)){
    last.to=minute;last.goalsFor+=outcome.goalsFor;last.goalsAgainst+=outcome.goalsAgainst;last.xgFor+=outcome.xgFor;last.xgAgainst+=outcome.xgAgainst;
  }else periods.push({from:minute,to:minute,rule:state.active,action:rule.action,since,change,...outcome});
}
