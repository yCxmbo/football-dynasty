/** Position-relevant, confidence-bounded evaluation of a known player. */
import {POSITION_WEIGHTS,POS_GROUP} from './ratings';
import {seenRange} from './transfers';
import {recruitmentPosition,squadNeeds} from './recruitment-analysis';
import {scoutingFreshness} from './scouting-intel';
import type {GameState,Player} from './types';

export type Suitability='unknown'|'upgrade'|'prospect'|'depth'|'review'|'outside';
export interface AttributeEstimate {attribute:string;low:number;high:number}
export function attributeEstimate(value:number,knowledge:number):[number,number]{
  const spread=Math.ceil((100-Math.max(0,Math.min(100,knowledge)))/20);
  return [Math.max(1,value-spread),Math.min(20,value+spread)];
}
export function scoutingEvaluation(s:GameState,p:Player){
  const intel=scoutingFreshness(s,p),k=intel.knowledge;
  const abilityRange=seenRange(p.ability,k),potentialRange=seenRange(p.potential,k);
  const strengths:AttributeEstimate[]=[],weaknesses:AttributeEstimate[]=[];
  let suitability:Suitability='unknown';
  if(k>=60){
    const weights=POSITION_WEIGHTS[POS_GROUP[p.pos]??'CM'];
    const estimates=[...new Set([...weights.key,...weights.imp])].filter(a=>Number.isFinite(p.attributes[a])).map(attribute=>{
      const [low,high]=attributeEstimate(p.attributes[attribute],k);return {attribute,low,high};
    });
    strengths.push(...estimates.filter(a=>a.low>=14).sort((a,b)=>b.low-a.low||a.attribute.localeCompare(b.attribute)).slice(0,3));
    weaknesses.push(...estimates.filter(a=>a.high<=10).sort((a,b)=>a.high-b.high||a.attribute.localeCompare(b.attribute)).slice(0,3));
    const need=squadNeeds(s).find(n=>n.position===recruitmentPosition(p.pos));
    if(!need)suitability='outside';
    else if(need.benchmark===undefined)suitability='review';
    else if(abilityRange[0]>=need.benchmark+4)suitability='upgrade';
    else if(p.age<=23&&potentialRange[0]>need.benchmark+5)suitability='prospect';
    else if(abilityRange[1]<need.benchmark-8)suitability='depth';
    else suitability='review';
  }
  return {...intel,abilityRange,potentialRange,strengths,weaknesses,suitability};
}
