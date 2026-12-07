import { identityFor, identityPlan, managerPersonality, type AIIdentity } from './ai-identity';
import { FORMATION_PREFERENCES, chooseAIFormation } from './ai-formation';
import { aiInstructions, withDefaults, type Instructions } from './instructions';
import { pressingCapacity } from './pressing';
import type { Formation } from './match';
import type { Player } from './types';
export const IDENTITY_LABELS:Record<AIIdentity,string>={balanced:'Balanced',possession:'Possession',pressing:'High pressing',counter:'Counterattacking',direct:'Direct play',wide:'Wide play'};
export interface OppositionIdentity {
  managerName?:string; identity:AIIdentity; risk:ReturnType<typeof managerPersonality>['risk']; flexible:boolean;
  preferred:readonly Formation[]; baseFormation:Formation; formation:Formation; capacity:number;
  opening:Instructions; leading:Instructions; trailing:Instructions;
}
export function oppositionIdentity(managerKey:string,managerName:string|undefined,formation:Formation,xi:Player[],ours:Player[],opponent?:Partial<Instructions>):OppositionIdentity {
  const identity=identityFor(managerKey), personality=managerPersonality(managerKey);
  const predicted=chooseAIFormation(identity,formation,xi);
  const avg=(players:Player[])=>players.length?players.reduce((n,p)=>n+p.ability,0)/players.length:80;
  const ratio=avg(predicted.xi)/Math.max(1,avg(ours));
  const capacity=pressingCapacity(predicted.xi.filter(p=>p.pos!=='GK').map(p=>({attrs:{Stamina:p.attributes.Stamina??10},fa:p.attributes,condition:p.condition??100})));
  const context=withDefaults(opponent);
  const plan=(minute:number,diff:number)=>identityPlan(aiInstructions(minute,diff,ratio,context),identity,minute,diff,ratio,capacity,context,managerKey);
  return {managerName,identity,...personality,preferred:FORMATION_PREFERENCES[identity],baseFormation:formation,formation:predicted.formation,capacity,opening:plan(1,0),leading:plan(75,1),trailing:plan(75,-1)};
}
