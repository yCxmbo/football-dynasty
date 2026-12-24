/** Optional network assignment budgets and geographic familiarity. Unconfigured saves retain legacy behavior. */
import { contractSeasonYear } from './contract-years';
import { NATION, nationCode } from './nations';
import type { GameState, Player } from './types';

export type CoverageScope='domestic'|'regional'|'worldwide';
export interface ScoutingCoverage { scope:CoverageScope; limit:number; year:number; spent:number; familiarity:Record<string,number> }
export interface AssignmentCoverage { clubId:string; countries:string[]; cost:number }
export interface CoverageRequest { kind:'brief'|'country'|'league'; target?:string }
const RATES:Record<CoverageScope,number>={domestic:1500,regional:3500,worldwide:6500};
const scopeName:Record<CoverageScope,string>={domestic:'Domestic coverage',regional:'Continental coverage',worldwide:'Worldwide coverage'};
export const coverageLabel=(scope:CoverageScope)=>scopeName[scope];
function nation(s:GameState,country:string){
  return nationCode(country.toUpperCase())??nationCode(s.world.countries.find(c=>c.id===country)?.name);
}
export function coveredCountries(s:GameState,scope:CoverageScope):string[]{
  const home=s.clubs[s.userClubId].country,code=nation(s,home),confed=code?NATION[code]?.confed:undefined;
  return s.world.countries.map(c=>c.id).filter(id=>scope==='worldwide'||id===home||(scope==='regional'&&!!confed&&NATION[nation(s,id)??'']?.confed===confed));
}
export function coverageOf(s:GameState):ScoutingCoverage|undefined{
  const plan=s.scoutingCoverage?.[s.userClubId];if(!plan)return;
  const year=contractSeasonYear(s,s.userClubId);
  return plan.year===year?plan:{...plan,year,spent:0};
}
export function configureCoverage(s:GameState,scope:CoverageScope,limit:number):string|null{
  if(!Object.prototype.hasOwnProperty.call(RATES,scope)||!Number.isSafeInteger(limit)||limit<0||limit>100_000_000)return 'Choose a valid scouting budget.';
  const current=coverageOf(s);
  if(current&&limit<current.spent)return 'Scouting budget cannot be below spending already committed.';
  (s.scoutingCoverage??={})[s.userClubId]={scope,limit,year:contractSeasonYear(s,s.userClubId),spent:current?.spent??0,familiarity:current?.familiarity??{}};
  return null;
}
export function playerScoutingCountry(s:GameState,p:Player):string|undefined{
  const club=s.clubs[p.clubId];if(club)return club.country;
  return s.world.countries.find(c=>nation(s,c.id)===p.nationality)?.id;
}
export function countryFamiliarity(s:GameState,country:string):number{
  const base=country===s.clubs[s.userClubId].country?40:0;
  return Math.max(base,Math.min(100,coverageOf(s)?.familiarity[country]??0));
}
/** Pure quote. Scope and paid amount are snapshotted so package changes never affect existing assignments. */
export function quoteCoverage(s:GameState,a:CoverageRequest,weeks:number):AssignmentCoverage|string|undefined{
  const plan=coverageOf(s);if(!plan)return;
  if(!Number.isInteger(weeks)||weeks<1||weeks>52)return 'Choose a valid assignment duration.';
  const all=coveredCountries(s,plan.scope);
  const target=a.kind==='country'?a.target:a.kind==='league'?s.world.leagues.find(l=>l.id===a.target)?.country:undefined;
  if(a.kind!=='brief'&&(!target||!all.includes(target)))return 'This destination is outside your scouting coverage.';
  const countries=target?[target]:all;
  if(!countries.length)return 'This destination is outside your scouting coverage.';
  // Charge the appropriate package rate per week, with cheaper local trips.
  const local=countries.every(c=>c===s.clubs[s.userClubId].country);
  const cost=weeks*(local?RATES.domestic:RATES[plan.scope]);
  if(cost>plan.limit-plan.spent)return 'The assignment exceeds the remaining scouting budget.';
  if(cost>s.clubs[s.userClubId].balance)return 'The club cannot afford this scouting assignment.';
  return {clubId:s.userClubId,countries,cost};
}
export function payCoverage(s:GameState,quote:AssignmentCoverage){
  const plan=coverageOf(s);if(!plan||quote.clubId!==s.userClubId)return;
  (s.scoutingCoverage??={})[s.userClubId]={...plan,spent:plan.spent+quote.cost};
  s.clubs[s.userClubId].balance-=quote.cost;
  if(s.ledger)s.ledger.expenses.staff+=quote.cost;
}
/** A weekly report builds local familiarity; the assignment must have been funded for that country. */
export function recordCoverage(s:GameState,quote:AssignmentCoverage,countries:readonly string[],observation:number){
  const plan=coverageOf(s);if(!plan||quote.clubId!==s.userClubId)return;
  const familiarity={...plan.familiarity};
  for(const country of new Set(countries))if(quote.countries.includes(country)){
    familiarity[country]=Math.min(100,countryFamiliarity(s,country)+3+Math.floor(Math.max(1,Math.min(20,observation))/5));
  }
  (s.scoutingCoverage??={})[s.userClubId]={...plan,familiarity};
}
