import {normalizeAutomation,type AutomationPlan} from './tactical-automation';
import {choice,encodeShare,envelope,object,shareName} from './share-format';
import {isFormation,slotsOf,type Formation} from './match';
import {PLAYER_INSTR,ROLE_BY_ID,fixRoles,type SlotRole,type PlayerInstr} from './roles';
import {DEFAULT_INSTRUCTIONS,INSTRUCTION_OPTIONS,type Instructions} from './instructions';
import {normalizeMovementPolicy,type MovementPolicy} from './positional-movement';
import {normalizePressingPolicy,type PressingPolicy} from './pressing-traps';
import type {Tactic} from './tactics';

export type PortableTactic=Omit<Tactic,'lineup'|'bench'|'fam'>;
function formation(v:unknown):Formation{
  if(typeof v!=='string'||v.length>2048||!isFormation(v))throw Error('invalid');
  return v;
}
function roles(v:unknown,f:Formation):SlotRole[]{
  if(!Array.isArray(v)||v.length!==11)throw Error('invalid');
  const out=v.map((value,i)=>{
    const r=object(value),id=r.role;
    if(typeof id!=='string'||!Object.prototype.hasOwnProperty.call(ROLE_BY_ID,id))throw Error('invalid');
    const def=ROLE_BY_ID[id];
    if(!def.slots.includes(slotsOf(f)[i]))throw Error('invalid');
    const duty=choice(r.duty,def.duties);
    const pi:PlayerInstr={};
    if(r.pi!==undefined){
      const raw=object(r.pi);
      for(const k of Object.keys(raw)){
        const option=PLAYER_INSTR.find(o=>o.key===k);
        if(!option)throw Error('invalid');
        Object.assign(pi,{[k]:choice(raw[k],option.options.map(o=>o.value))});
      }
    }
    return {role:id,duty,...(Object.keys(pi).length?{pi}:{})};
  });
  return fixRoles(f,out);
}
function instructions(v:unknown):Instructions{
  const raw=object(v),out={...DEFAULT_INSTRUCTIONS};
  for(const k of Object.keys(raw)){
    const opt=INSTRUCTION_OPTIONS.find(o=>o.key===k);
    if(!opt)throw Error('invalid');
    Object.assign(out,{[k]:choice(raw[k],opt.options.map(o=>o.value))});
  }
  return out;
}
function movement(v:unknown):MovementPolicy{
  const raw=object(v);
  return normalizeMovementPolicy({left:choice<MovementPolicy['left']>(raw.left,['auto','overlap','underlap','hold']),right:choice<MovementPolicy['right']>(raw.right,['auto','overlap','underlap','hold']),restDefence:choice<MovementPolicy['restDefence']>(raw.restDefence,['balanced','secure','commit'])});
}
function pressing(v:unknown):PressingPolicy{
  const raw=object(v);
  return normalizePressingPolicy({trap:choice<PressingPolicy['trap']>(raw.trap,['none','central','wide','left','right']),distribution:choice<PressingPolicy['distribution']>(raw.distribution,['normal','force-long']),trigger:choice<NonNullable<PressingPolicy['trigger']>>(raw.trigger??'none',['none','poor-control','short-build-up','fatigued']),commitment:choice<NonNullable<PressingPolicy['commitment']>>(raw.commitment??'balanced',['balanced','controlled','aggressive'])});
}
function automation(v:unknown):AutomationPlan{const plan=normalizeAutomation(v);if(!plan)throw Error('invalid');return plan;}
function parseTactic(value:unknown):PortableTactic{
  const p=object(value),base=formation(p.formation),att=p.attFormation===undefined?undefined:formation(p.attFormation),def=p.defFormation===undefined?undefined:formation(p.defFormation);
  return {name:shareName(p.name,24),formation:base,...(att?{attFormation:att}:{}),...(def?{defFormation:def}:{}),roles:roles(p.roles,base),instr:instructions(p.instr),
    ...(p.attRoles===undefined?{}:{attRoles:roles(p.attRoles,att??base)}),...(p.defRoles===undefined?{}:{defRoles:roles(p.defRoles,def??base)}),
    ...(p.automation===undefined?{}:{automation:automation(p.automation)}),...(p.movement===undefined?{}:{movement:movement(p.movement)}),...(p.pressing===undefined?{}:{pressing:pressing(p.pressing)})};
}
export function exportTactic(t:Tactic):string{
  // Explicitly reconstruct portable fields. Player selection and familiarity never travel.
  const p=parseTactic(t);
  return encodeShare('tactic',{plan:p});
}
export function readTactic(text:string):PortableTactic|undefined{
  try{return parseTactic(envelope(text,'tactic').plan);}catch{return undefined;}
}
