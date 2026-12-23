import {automationFormations,normalizeAutomation,type AutomationPlan} from './tactical-automation';
import { familiarityGain } from './manager';
/* Tactics: a saved tactical library (formation, roles and duties, instructions), style presets to start from, and
   familiarity. A squad needs time to learn a shape and a way of playing: a new formation or a big change of
   instructions costs a little on the pitch until it has been played a few times. */
import { DEFAULT_INSTRUCTIONS, withDefaults, type Instructions } from './instructions';
import { pickLineup, slotsOf, BUILTIN_FORMATIONS, isFormation, customShape, type Formation } from './match';
import { fixRoles, type Duty, type SlotRole } from './roles';
import type { GameState } from './types';
import { normalizePressingPolicy, type PressingPolicy } from './pressing-traps';
import { squadOf } from './index';
import { repairTacticXi, remapTacticXi, cleanBenchPreferences, MAX_TACTIC_BENCH } from './tactic-selection';
export { MAX_TACTIC_BENCH } from './tactic-selection';
import { phaseFormation, phaseRoleField, phaseRolePlan, normalizedPhasePlans, type RolePhase, type PhaseRolePlan } from './phase-roles';

import { normalizeMovementPolicy, type MovementPolicy } from './positional-movement';

export interface Tactic extends PhaseRolePlan { automation?: AutomationPlan; movement?: MovementPolicy; pressing?: PressingPolicy; /** Optional saved starting XI and ordered substitute preferences. */ lineup?: string[]; bench?: string[]; name: string; formation: Formation; /** A different shape without the ball (none: the same). */ defFormation?: Formation; attFormation?: Formation; roles: SlotRole[]; instr: Instructions; /** How well the squad knows these instructions, 0–100. */ fam: number }
export interface TacticsState { slots: Tactic[]; active: number; customFormations?: Formation[] }
export const MAX_TACTICS = 12;
export const MAX_CUSTOM_FORMATIONS = 24;

export interface StylePreset { id: string; name: string; desc: string; formation: Formation; attFormation?: Formation; defFormation?: Formation; roles: Partial<Record<string, Array<[string, Duty]>>>; instr: Partial<Instructions> }

/** Starting points. Roles are given per slot position, in slot order. */
export const STYLE_PRESETS: StylePreset[] = [
  { id: 'press', name: 'High press', desc: 'Win the ball high and fast; counter-press the moment it is lost. Demanding on fitness.', formation: '4-3-3',
    roles: { GK: [['sk', 'S']], LB: [['wb', 'S']], RB: [['wb', 'S']], CB: [['bpd', 'D'], ['cd', 'D']], CM: [['b2b', 'S'], ['dm', 'D'], ['mez', 'A']], LW: [['if', 'A']], RW: [['if', 'A']], ST: [['pf', 'A']] },
    instr: { mentality: 'positive', passing: 'mixed', tempo: 'fast', onLoss: 'counterpress', onWin: 'counter', block: 'high', line: 'high', press: 'high', tackling: 'hard' } },
  { id: 'possession', name: 'Possession', desc: 'Keep the ball, move it patiently and work the opening; win it back quickly. Defends in a 4-1-4-1.', formation: '4-3-3 DM', defFormation: '4-1-4-1',
    roles: { GK: [['sk', 'S']], LB: [['ifb', 'D']], RB: [['wb', 'S']], CB: [['bpd', 'D'], ['bpd', 'D']], DM: [['dlp', 'D']], CM: [['ap', 'S'], ['mez', 'S']], LW: [['iw', 'S']], RW: [['w', 'A']], ST: [['f9', 'S']] },
    instr: { mentality: 'positive', passing: 'short', tempo: 'slow', width: 'normal', approach: 'middle', finalThird: 'patient', onLoss: 'counterpress', onWin: 'hold', block: 'mid', line: 'high', press: 'medium' } },
  { id: 'counter', name: 'Counter-attack', desc: 'Sit compact, invite them on and break at speed into the space they leave. Defends in a 4-4-1-1.', formation: '4-2-3-1', defFormation: '4-4-1-1',
    roles: { LB: [['fb', 'D']], RB: [['fb', 'D']], DM: [['dm', 'D'], ['dlp', 'S']], LW: [['if', 'A']], RW: [['w', 'S']], AM: [['ss', 'A']], ST: [['af', 'A']] },
    instr: { mentality: 'cautious', passing: 'direct', tempo: 'fast', onLoss: 'regroup', onWin: 'counter', block: 'low', line: 'deep', press: 'low' } },
  { id: 'wings', name: 'Wing play', desc: 'Get the ball wide, beat the full-back and cross for a big target in the box.', formation: '4-4-2',
    roles: { LB: [['wb', 'S']], RB: [['wb', 'S']], LM: [['w', 'A']], RM: [['w', 'A']], CM: [['b2b', 'S'], ['dlp', 'D']], ST: [['tf', 'S'], ['af', 'A']] },
    instr: { mentality: 'positive', passing: 'mixed', width: 'wide', approach: 'flanks', finalThird: 'mixed', block: 'mid', press: 'medium' } },
  { id: 'direct', name: 'Direct', desc: 'Go long early to a target forward, win the second balls and turn the opposition around.', formation: '4-4-1-1',
    roles: { CB: [['nnd', 'D'], ['cd', 'D']], CM: [['bwm', 'D'], ['b2b', 'S']], LM: [['wm', 'S']], RM: [['wm', 'S']], AM: [['ss', 'A']], ST: [['tf', 'S']] },
    instr: { mentality: 'balanced', passing: 'direct', tempo: 'fast', approach: 'flanks', finalThird: 'shoot', onWin: 'counter', tackling: 'hard' } },
  { id: 'block', name: 'Low block', desc: 'Defend deep in numbers, protect the box and hit them on the break.', formation: '5-4-1',
    roles: { LWB: [['wb', 'D']], RWB: [['wb', 'D']], CB: [['cd', 'D'], ['nnd', 'D'], ['cd', 'D']], CM: [['dm', 'D'], ['car', 'S']], LM: [['dw', 'S']], RM: [['dw', 'S']], ST: [['tf', 'S']] },
    instr: { mentality: 'defensive', passing: 'direct', tempo: 'normal', width: 'narrow', onLoss: 'regroup', onWin: 'counter', block: 'low', line: 'deep', press: 'low', tackling: 'normal' } },
  { id: 'gegenpress', name: 'Gegenpressing', desc: 'Recover possession immediately and attack before the opposition reorganizes. Requires exceptional stamina.', formation: '4-3-3 DM', attFormation: '3-4-3', defFormation: '4-1-4-1',
    roles: { GK: [['sk','S']], CB: [['bpd','D'],['cd','D']], LB: [['ifb','D']], RB: [['wb','A']], DM: [['anc','D']], CM: [['b2b','S'],['mez','A']], LW: [['if','A']], RW: [['w','S']], ST: [['pf','A']] },
    instr: { mentality:'positive', passing:'mixed', tempo:'fast', onLoss:'counterpress', onWin:'counter', block:'high', line:'high', press:'high', distribution:'short', crossing:'low' } },
  { id: 'tiki-taka', name: 'Tiki-Taka', desc: 'Patient short passing, central overloads and a false nine. Vulnerable to coordinated high pressing.', formation:'4-3-3 DM', attFormation:'3-4-3', defFormation:'4-1-4-1',
    roles:{ GK:[['sk','S']], CB:[['bpd','D']], LB:[['ifb','D']], RB:[['iwb','S']], DM:[['dlp','D']], CM:[['ap','S'],['mez','S']], LW:[['if','A']], RW:[['w','S']], ST:[['f9','S']] },
    instr:{ mentality:'positive', passing:'short', tempo:'slow', width:'narrow', approach:'middle', finalThird:'patient', onLoss:'counterpress', onWin:'hold', line:'high', distribution:'short', crossing:'low' } },
  { id: 'vertical-tiki', name:'Vertical Tiki-Taka', desc:'Quick central combinations and penetrating runs rather than possession for its own sake.', formation:'4-4-2 diamond', defFormation:'4-4-2',
    roles:{ LB:[['wb','S']], RB:[['wb','S']], CB:[['bpd','D']], DM:[['dlp','D']], CM:[['b2b','S'],['mez','A']], AM:[['ap','S']], ST:[['dlf','S'],['af','A']] },
    instr:{ mentality:'positive', passing:'short', tempo:'fast', width:'narrow', approach:'middle', finalThird:'patient', onLoss:'counterpress', onWin:'counter', press:'medium', distribution:'short', crossing:'low' } },
  { id: 'route-one', name:'Route One', desc:'Bypass midfield pressure with long distribution, aerial duels and second balls.', formation:'4-4-2',
    roles:{ GK:[['gk','D']], CB:[['nnd','D'],['cd','D']], LB:[['fb','D']], RB:[['fb','D']], CM:[['bwm','D'],['b2b','S']], LM:[['w','S']], RM:[['w','S']], ST:[['tf','S'],['af','A']] },
    instr:{ mentality:'balanced', passing:'direct', tempo:'fast', approach:'flanks', width:'wide', distribution:'long', crossing:'high', onWin:'counter', onLoss:'regroup', line:'normal' } },
  { id: 'catenaccio', name:'Catenaccio', desc:'A compact back five with a covering defender and disciplined counterattacks.', formation:'5-3-2', defFormation:'5-4-1',
    roles:{ GK:[['gk','D']], CB:[['stp','D'],['cov','D'],['cd','D']], LWB:[['wb','D']], RWB:[['wb','D']], DM:[['dm','D']], CM:[['dlp','S'],['car','S']], ST:[['dlf','S'],['af','A']] },
    instr:{ mentality:'defensive', passing:'direct', tempo:'normal', width:'narrow', defWidth:'narrow', creativity:'disciplined', overlap:'hold', onLoss:'regroup', onWin:'counter', block:'low', line:'deep', press:'low', tackling:'stay' } },
  { id: 'fluid-counter', name:'Fluid Counterattack', desc:'Maintain a compact midfield and release creative runners when possession is recovered.', formation:'4-2-3-1', attFormation:'4-2-4', defFormation:'4-4-1-1',
    roles:{ LB:[['fb','S']], RB:[['fb','D']], CB:[['cd','D']], DM:[['dm','D'],['sv','S']], AM:[['ap','S']], LW:[['if','A']], RW:[['w','A']], ST:[['chf','A']] },
    instr:{ mentality:'cautious', passing:'mixed', tempo:'fast', onLoss:'regroup', onWin:'counter', block:'mid', line:'normal', press:'medium', creativity:'expressive' } },
  { id: 'total-football', name:'Total Football', desc:'Flexible positional movement, creative freedom and aggressive occupation of space. Demands versatile players.', formation:'4-3-3 DM', attFormation:'3-4-3', defFormation:'4-1-4-1',
    roles:{ GK:[['sk','S']], CB:[['lib','S'],['bpd','D']], LB:[['ifb','D']], RB:[['wb','A']], DM:[['hb','D']], CM:[['rpm','S'],['mez','A']], LW:[['if','A']], RW:[['w','S']], ST:[['f9','S']] },
    instr:{ mentality:'positive', passing:'short', tempo:'normal', width:'wide', creativity:'expressive', overlap:'overlap', onLoss:'counterpress', onWin:'hold', line:'high', block:'high', press:'medium', distribution:'short' } },
  { id: 'balanced', name: 'Balanced', desc: 'A solid all-round setup with no extremes.', formation: '4-2-3-1',
    roles: { DM: [['dm', 'D'], ['b2b', 'S']], AM: [['am', 'S']], LW: [['iw', 'S']], RW: [['w', 'A']] },
    instr: {} },
];

/** Builds a tactic from a preset (roles filled in slot order, the rest defaults). */
export function presetTactic(p: StylePreset, name = p.name): Tactic {
  const used: Record<string, number> = {};
  const base = fixRoles(p.formation);
  const roles = slotsOf(p.formation).map((slot, i) => {
    const list = p.roles[slot];
    const n = used[slot] = (used[slot] ?? -1) + 1;
    const pick = list?.[Math.min(n, list.length - 1)];
    return pick ? { role: pick[0], duty: pick[1] } : base[i];
  });
  return { name, formation: p.formation, ...(p.defFormation ? { defFormation: p.defFormation } : {}), ...(p.attFormation ? { attFormation: p.attFormation } : {}), roles: fixRoles(p.formation, roles), instr: withDefaults(p.instr), fam: 30 };
}

const PRESET = (id: string) => STYLE_PRESETS.find((p) => p.id === id)!;

/** Existing saves retain their three tactics; new slots can be added. */
export function tacticsOf(s: GameState): TacticsState {
  if (!s.tactics) {
    s.tactics = { active: 0, slots: [
      { name: 'Tactic A', formation: s.formation, attFormation: s.attFormation, defFormation: s.defFormation, roles: fixRoles(s.formation, s.roles), instr: withDefaults(s.instructions), fam: 70, ...(s.lineup ? {lineup:[...s.lineup]} : {}) },
      presetTactic(PRESET('counter'), 'Tactic B'),
      presetTactic(PRESET('press'), 'Tactic C'),
    ] };
  }
  return s.tactics;
}

/** Copies the active tactic into what is played. */
function applyActive(s: GameState) {
  const t = tacticsOf(s).slots[tacticsOf(s).active];
  s.formation = t.formation;
  s.attFormation = t.attFormation && t.attFormation !== t.formation ? t.attFormation : undefined;
  s.defFormation = t.defFormation && t.defFormation !== t.formation ? t.defFormation : undefined;
  s.roles = fixRoles(t.formation, t.roles);
  s.instructions = { ...t.instr };
}


/** The root lineup is authoritative while a tactic is active (rotation and other screens also edit it). */
export function snapshotTacticSelection(s:GameState) {
  const ts=tacticsOf(s),t=ts.slots[ts.active];
  const squad=squadOf(s,s.userClubId);
  t.lineup=repairTacticXi(s.formation,s.lineup,squad);
  if(t.bench)t.bench=cleanBenchPreferences(t.bench,squad,t.lineup);
}
function restoreTacticSelection(s:GameState,t:Tactic,fallback?:readonly string[]){
  const squad=squadOf(s,s.userClubId);
  s.lineup=repairTacticXi(t.formation,t.lineup??fallback??pickLineup(squad,t.formation),squad);
  snapshotTacticSelection(s);
}
export function preferredBenchIds(s:GameState):string[]{
  const t=s.tactics?.slots[s.tactics.active];
  return cleanBenchPreferences(t?.bench??[],squadOf(s,s.userClubId),s.lineup);
}
export function toggleTacticBench(s:GameState,id:string):boolean{
  const ts=tacticsOf(s),t=ts.slots[ts.active],current=preferredBenchIds(s);
  if(current.includes(id)){t.bench=current.filter(x=>x!==id);return true;}
  if(current.length>=MAX_TACTIC_BENCH)return false;
  const next=cleanBenchPreferences([...current,id],squadOf(s,s.userClubId),s.lineup);
  if(!next.includes(id))return false;
  t.bench=next;return true;
}
export function resetTacticBench(s:GameState){
  const ts=tacticsOf(s);delete ts.slots[ts.active].bench;
}

/** Saves edits to the active tactic: changed instructions cost familiarity (6 a setting). */
export function saveActive(s: GameState, change: { formation?: Formation; defFormation?: Formation | null; attFormation?: Formation | null; roles?: SlotRole[]; instr?: Partial<Instructions> }) {
  ensureFamiliarity(s);
  const ts = tacticsOf(s), t = ts.slots[ts.active];
  const beforeShape=s.formation;
  const beforeAtt=phaseFormation(t,'attack'), beforeDef=phaseFormation(t,'defence');
  if (change.formation && change.formation !== t.formation) { t.formation = change.formation; t.roles = fixRoles(change.formation, t.roles); }
  if (change.attFormation !== undefined) { if (change.attFormation && change.attFormation !== t.formation) t.attFormation = change.attFormation; else delete t.attFormation; }
  if (change.defFormation !== undefined) { if (change.defFormation && change.defFormation !== t.formation) t.defFormation = change.defFormation; else delete t.defFormation; }
  if (phaseFormation(t,'attack')!==beforeAtt) delete t.attRoles;
  if (phaseFormation(t,'defence')!==beforeDef) delete t.defRoles;
  if (change.roles) t.roles = fixRoles(t.formation, change.roles);
  if (change.instr) {
    const next = { ...t.instr, ...change.instr };
    const changed = (Object.keys(change.instr) as Array<keyof Instructions>).filter((k) => t.instr[k] !== next[k]).length;
    t.fam = Math.max(20, t.fam - changed * 6);
    t.instr = next;
  }
  applyActive(s);
  if(s.formation!==beforeShape){s.lineup=repairTacticXi(s.formation,remapTacticXi(beforeShape,s.formation,s.lineup),squadOf(s,s.userClubId));snapshotTacticSelection(s);}
}


/** The saved plan belongs to the tactic, not the player or global manager state. */
export function setPhaseRole(s: GameState, phase: RolePhase, index: number, role: SlotRole) {
  const ts=tacticsOf(s), t=ts.slots[ts.active], field=phaseRoleField(phase);
  const roles=phaseRolePlan(t,phase);
  if (!Number.isInteger(index)||index<0||index>=roles.length) return;
  const before=JSON.stringify(roles[index]);
  roles[index]=role;
  const next=fixRoles(phaseFormation(t,phase),roles);
  if(t[field] && JSON.stringify(next[index])===before) return;
  t[field]=next;
  t.fam=Math.max(20,t.fam-2);
}
export function resetPhaseRoles(s: GameState, phase: RolePhase) {
  const ts=tacticsOf(s), t=ts.slots[ts.active], field=phaseRoleField(phase);
  if(t[field]) { delete t[field]; t.fam=Math.max(20,t.fam-2); }
}
/** Old saves and contexts without a matching tactic retain the previous match engine behaviour. */
export function activePhaseRoles(s: GameState): PhaseRolePlan {
  const t=s.tactics?.slots[s.tactics.active];
  if(!t||t.formation!==s.formation||phaseFormation(t,'attack')!==phaseFormation(s,'attack')||phaseFormation(t,'defence')!==phaseFormation(s,'defence')) return {};
  return normalizedPhasePlans(t);
}

/** Defaults are stored per tactic; fixture-specific opponent IDs belong to match preparation. */
export function activePressingPolicy(s:GameState):PressingPolicy|undefined {
  const t=s.tactics?.slots[s.tactics.active];
  return t&&t.formation===s.formation?t.pressing:undefined;
}
export function setTacticPressing(s:GameState,change:Partial<PressingPolicy>|null){
  const ts=tacticsOf(s),t=ts.slots[ts.active],before=normalizePressingPolicy(t.pressing);
  const next=normalizePressingPolicy(change===null?undefined:{...before,...change});
  if(JSON.stringify(before)===JSON.stringify(next))return;
  if(change===null)delete t.pressing;else t.pressing=next;
  t.fam=Math.max(20,t.fam-2);
}

export function activeMovementPolicy(s:GameState):MovementPolicy|undefined {
  const t=s.tactics?.slots[s.tactics.active];
  return t&&t.formation===s.formation&&t.movement?normalizeMovementPolicy(t.movement):undefined;
}
export function setTacticMovement(s:GameState,change:Partial<MovementPolicy>|null){
  const ts=tacticsOf(s),t=ts.slots[ts.active];
  const next=change===null?undefined:normalizeMovementPolicy({...t.movement,...change});
  if(JSON.stringify(t.movement)===JSON.stringify(next))return;
  if(next)t.movement=next;else delete t.movement;
  t.fam=Math.max(20,t.fam-2);
}

export function activeAutomation(s:GameState):AutomationPlan|undefined{
  const t=s.tactics?.slots[s.tactics.active];
  return t&&t.formation===s.formation?normalizeAutomation(t.automation):undefined;
}
export function setTacticAutomation(s:GameState,raw:AutomationPlan){
  const plan=normalizeAutomation(raw);if(!plan)return;
  const ts=tacticsOf(s);ts.slots[ts.active].automation=plan;
}

/** Switches to another saved tactic. */
export function switchTactic(s: GameState, index: number) {
  ensureFamiliarity(s);
  const ts = tacticsOf(s);
  if (!Number.isInteger(index)||index < 0 || index >= ts.slots.length||index===ts.active) return;
  snapshotTacticSelection(s);
  const previous=s.formation, lineup=[...s.lineup];
  ts.active = index;
  applyActive(s);
  restoreTacticSelection(s,ts.slots[index],previous===s.formation?lineup:undefined);
}

/** Replaces the active tactic with a style preset (keeping its name). */
export function loadPreset(s: GameState, presetId: string) {
  ensureFamiliarity(s);
  const ts = tacticsOf(s), p = PRESET(presetId);
  if (!p) return;
  snapshotTacticSelection(s);
  const old=ts.slots[ts.active];
  const next=presetTactic(p,old.name);
  next.lineup=remapTacticXi(old.formation,next.formation,s.lineup);
  if(old.bench)next.bench=[...old.bench];
  ts.slots[ts.active]=next;
  applyActive(s);
  restoreTacticSelection(s,next);
}

export function renameTactic(s: GameState, index: number, name: string) {
  const t = tacticsOf(s).slots[index];
  if (t && name.trim()) t.name = name.trim().slice(0, 24);
}

/** Available formations are scoped to the manager's saved tactic library.
 * Include shapes referenced by tactics or the active lineup for migrated saves. */
export function availableFormations(s: Pick<GameState,'tactics'|'formation'|'attFormation'|'defFormation'>): Formation[] {
  return [...new Set<Formation>([...BUILTIN_FORMATIONS,...(s.tactics?.customFormations ?? []),
    ...[s.formation,s.attFormation,s.defFormation,...(s.tactics?.slots.flatMap(t=>[t.formation,t.attFormation,t.defFormation,...automationFormations(t.automation)]) ?? [])].filter((f): f is Formation=>!!f && isFormation(f))])].filter(isFormation);
}
export function registerCustomFormation(s: GameState, formation: Formation): boolean {
  if (!customShape(formation)) return false;
  const ts=tacticsOf(s), library=ts.customFormations ??= [];
  if(library.includes(formation)) return true;
  if(library.length>=MAX_CUSTOM_FORMATIONS) return false;
  library.push(formation);
  return true;
}
/** A referenced formation remains available to every saved tactic. */
export function removeCustomFormation(s: GameState,formation: Formation): boolean {
  const ts=tacticsOf(s);
  if (activeShapes(s).includes(formation) || ts.slots.some(t=>[t.formation,t.attFormation,t.defFormation,...automationFormations(t.automation)].includes(formation))) return false;
  if (!ts.customFormations?.includes(formation)) return false;
  ts.customFormations=ts.customFormations.filter(f=>f!==formation);
  return true;
}
export function addTactic(s: GameState, duplicate: boolean): boolean {
  const ts=tacticsOf(s);
  if(ts.slots.length>=MAX_TACTICS) return false;
  snapshotTacticSelection(s);
  const active=ts.slots[ts.active];
  let n=ts.slots.length+1;
  while(ts.slots.some(t=>t.name===`Tactic ${n}`)) n++;
  const next: Tactic=duplicate ? {...structuredClone(active),name:`Tactic ${n}`} :
    {name:`Tactic ${n}`,formation:active.formation,roles:fixRoles(active.formation),instr:withDefaults(undefined),fam:30,lineup:[...s.lineup]};
  ts.slots.push(next);
  switchTactic(s,ts.slots.length-1);
  return true;
}
/** Keep at least one tactic and choose a valid active slot after deletion. */
export function deleteTactic(s: GameState,index: number): boolean {
  const ts=tacticsOf(s);
  if(ts.slots.length<=1 || !Number.isInteger(index) || index<0 || index>=ts.slots.length) return false;
  const removingActive=index===ts.active;
  if(!removingActive)snapshotTacticSelection(s);
  ts.slots.splice(index,1);
  if(index<ts.active) ts.active--;
  else if(removingActive) ts.active=Math.min(index,ts.slots.length-1);
  if(removingActive){applyActive(s);restoreTacticSelection(s,ts.slots[ts.active]);}
  return true;
}

/* ---------- familiarity ---------- */
const FLOOR = 25;
/** The squad knows the shape it plays at the start. */
export function ensureFamiliarity(s: GameState) { s.familiarity ??= { [s.formation]: 75 }; return s.familiarity; }
export const formationFamiliarity = (s: GameState, f: Formation) => s.familiarity?.[f] ?? (f === s.formation && !s.familiarity ? 75 : FLOOR);

/** Distinct configured shapes: shared formations learn once per match. */
export function activeShapes(s: Pick<GameState, 'formation' | 'attFormation' | 'defFormation'>): Formation[] {
  return [...new Set([s.formation, s.attFormation ?? s.formation, s.defFormation ?? s.formation])];
}

/** Familiarity with the tactic you play now, 0–100: mostly the shape, partly the instructions. */
export function familiarity(s: GameState) {
  const ts = tacticsOf(s);
  const shapes = activeShapes(s);
  const shape = shapes.reduce((sum, f) => sum + formationFamiliarity(s, f), 0) / shapes.length;
  return Math.round(shape * 0.7 + ts.slots[ts.active].fam * 0.3);
}
/** On the pitch: about −2.5% with a brand-new tactic, nothing once it is fully learned. */
export const familiarityFactor = (fam: number) => 0.975 + 0.025 * Math.min(100, fam) / 100;

/** After each of your matches: the shape and instructions you used sink in. */
export function learnFromMatch(s: GameState) {
  const fam = ensureFamiliarity(s);
  const k = familiarityGain(s);
  for (const f of activeShapes(s)) fam[f] = Math.min(100, (fam[f] ?? FLOOR) + 6 * k);
  const ts = tacticsOf(s);
  ts.slots[ts.active].fam = Math.min(100, ts.slots[ts.active].fam + 8 * k);
}

/** Each league week: shapes you aren't using fade slowly. */
export function weeklyFamiliarity(s: GameState) {
  if (!s.familiarity) return;
  const active = new Set<string>(activeShapes(s));
  for (const [f, v] of Object.entries(s.familiarity)) if (!active.has(f) && v > FLOOR) s.familiarity[f] = Math.max(FLOOR, v - 1);
}

/** A new club: the squad doesn't know your ideas yet. */
export function resetFamiliarity(s: GameState) {
  s.familiarity = { [s.formation]: 45 };
  for (const t of tacticsOf(s).slots) t.fam = 40;
}

export { DEFAULT_INSTRUCTIONS };
