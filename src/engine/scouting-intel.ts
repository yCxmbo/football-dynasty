/** Timestamped scouting confidence. Undated legacy knowledge is intentionally preserved. */
import {dateOf} from './windows';
import type {GameState,Player} from './types';
export const BASE_SCOUTING_KNOWLEDGE=25;
export type IntelSource='network'|'profile'|'observation';
export interface ScoutingIntel { clubId:string; lastSeen:string; source:IntelSource; applied:number }
const DAY=86400000;
const validDate=(d:string)=>/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
const elapsed=(from:string,to:string)=>validDate(from)&&validDate(to)?Math.max(0,Math.floor((Date.parse(to)-Date.parse(from))/DAY)):0;
const periods=(days:number)=>Math.max(0,Math.floor((days-60)/30));
export function intelOf(s:GameState,playerId:string):ScoutingIntel|undefined{
  const entry=s.scoutingIntel?.[playerId];return entry?.clubId===s.userClubId?entry:undefined;
}
/** Report information is accurate for 60 days; every further 30 days loses five points, down to the base. */
export function effectiveKnowledge(s:GameState,p:Player,date=dateOf(s)):number{
  if(p.clubId===s.userClubId)return 100;
  const raw=s.knowledge[p.id]??BASE_SCOUTING_KNOWLEDGE,entry=intelOf(s,p.id);
  if(!entry)return raw;
  const due=Math.max(0,periods(elapsed(entry.lastSeen,date))-entry.applied);
  return Math.max(Math.min(raw,BASE_SCOUTING_KNOWLEDGE),raw-due*5);
}
export function recordScoutingIntel(s:GameState,p:Player,knowledge:number,source:IntelSource,date=dateOf(s)):number{
  if(p.clubId===s.userClubId)return 100;
  const k=Math.max(effectiveKnowledge(s,p,date),Math.min(100,Math.max(0,knowledge)));
  s.knowledge[p.id]=k;
  const previous=intelOf(s,p.id);
  if(validDate(date)&&(!previous||date>=previous.lastSeen))(s.scoutingIntel??={})[p.id]={clubId:s.userClubId,lastSeen:date,source,applied:0};
  return k;
}
/** Persist aged values for consumers of the legacy knowledge map. Idempotent for a given day. */
export function ageScoutingIntel(s:GameState,date=dateOf(s)){
  if(!s.scoutingIntel||!validDate(date))return;
  for(const [id,entry] of Object.entries(s.scoutingIntel)){
    const p=s.players[id];
    if(!p||entry.clubId!==s.userClubId||p.clubId===s.userClubId||s.knowledge[id]===undefined){delete s.scoutingIntel[id];continue;}
    const due=periods(elapsed(entry.lastSeen,date));
    if(due<=entry.applied)continue;
    s.knowledge[id]=effectiveKnowledge(s,p,date);entry.applied=due;
  }
}
export function scoutingFreshness(s:GameState,p:Player,date=dateOf(s)){
  const entry=intelOf(s,p.id),knowledge=effectiveKnowledge(s,p,date),days=entry?elapsed(entry.lastSeen,date):undefined;
  const confidence=knowledge>=100?'complete':knowledge>=80?'high':knowledge>=60?'medium':'low';
  const freshness=days===undefined?'undated':days>=90?'stale':days>60?'aging':'fresh';
  return {knowledge,confidence,freshness,days,lastSeen:entry?.lastSeen,source:entry?.source} as const;
}
