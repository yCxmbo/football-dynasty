import {staffRenewalPremium,type StaffCareer} from './staff-career';
import { endScoutObservations } from './player-observations';
import {endStaffCourses,type Qualification} from './staff-development';
import {coachingPlanOf,coachingDevelopmentFactor,coachingFitnessFactor,coachingRehearsalFactor} from './coaching-plan';
import { legendCandidates } from './legends';
import { fansOf } from './fans';
import { dateOf } from './windows';
/* Your backroom staff. Each role is rated 1–20; 10 is neutral, better staff help, worse staff hurt.
   Coach: development. Fitness coach: recovery and training injuries. Physio: injury length.
   Chief scout: scouting speed. Youth coach: youth intake. Assistant: low morale recovers. */
import { nameFor } from './namepools';
import { generatedNationality } from './nations';
import { createRng, type Rng } from './rng';
import type { GameState } from './types';

export type CoreStaffRole = 'assistant' | 'coach' | 'fitness' | 'physio' | 'scout' | 'youth';
export type SpecialistRole = 'attackingCoach'|'defensiveCoach'|'goalkeepingCoach'|'performanceAnalyst'|'sportsScientist'|'directorOfFootball'|'technicalDirector'|'recruitmentAnalyst';
export type StaffRole = CoreStaffRole | SpecialistRole;
export const ROLES: Array<{ role: CoreStaffRole; title: string; effect: string }> = [
  { role: 'assistant', title: 'Assistant manager', effect: 'Unhappy players recover their morale sooner.' },
  { role: 'coach', title: 'First-team coach', effect: 'Players develop faster in training.' },
  { role: 'fitness', title: 'Fitness coach', effect: 'Faster recovery between matches, fewer training injuries.' },
  { role: 'physio', title: 'Physio', effect: 'Injured players return sooner.' },
  { role: 'scout', title: 'Chief scout', effect: 'Scouting reports fill in faster.' },
  { role: 'youth', title: 'Youth coach', effect: 'Better youngsters in the yearly intake.' },
];

export const SPECIALISTS: ReadonlyArray<{role:SpecialistRole;title:string;effect:string;skills:readonly [string,string]}> = [
  {role:'attackingCoach',title:'Attacking coach',effect:'Improves development of attacking midfielders, wingers and forwards.',skills:['Attacking coaching','Technical coaching']},
  {role:'defensiveCoach',title:'Defensive coach',effect:'Improves development of defenders and defensive midfielders.',skills:['Defensive coaching','Tactical coaching']},
  {role:'goalkeepingCoach',title:'Goalkeeping coach',effect:'Improves goalkeeper development.',skills:['Goalkeeper coaching','Handling coaching']},
  {role:'performanceAnalyst',title:'Performance analyst',effect:'Accelerates fixture-specific opposition rehearsal.',skills:['Tactical analysis','Data analysis']},
  {role:'sportsScientist',title:'Sports scientist',effect:'Reduces training injury risk.',skills:['Sports science','Load management']},
  {role:'directorOfFootball',title:'Director of football',effect:'Prepares recruitment offers for manager approval.',skills:['Transfer negotiation','Recruitment planning']},
  {role:'technicalDirector',title:'Technical director',effect:'Reviews staffing needs and attracts staff applicants.',skills:['Staff recruitment','Staff assessment']},
  {role:'recruitmentAnalyst',title:'Recruitment analyst',effect:'Ranks known targets against squad needs and available budgets.',skills:['Recruitment analysis','Performance assessment']},
];
export const ALL_STAFF_ROLES=[...ROLES,...SPECIALISTS];
export const isSpecialist=(role:StaffRole):role is SpecialistRole=>SPECIALISTS.some(x=>x.role===role);
export interface StaffContract { signed: string; expires: string; warned?: boolean }
export interface StaffOffer { years: number; wage: number }
export interface StaffMember { id: string; name: string; nationality: string; age: number; role: StaffRole; rating: number; wage: number; qualification?:Qualification; career?:StaffCareer; /** One of your club's legends, back on the staff. */ legend?: boolean; formerPlayerId?: string; contract?: StaffContract }

export const staffWage = (rating: number) => Math.round((rating * rating * 140 + 800) / 100) * 100;
/** The best a club can attract: smaller clubs can't sign top staff. */
export const maxRatingFor = (reputation: number) => Math.min(20, Math.round(reputation / 5 + 4));

function person(rng: Rng, s: GameState, role: StaffRole, rating: number, country?: string): StaffMember {
  const nationality = generatedNationality(rng, country);
  return { id: `st${s.nextId++}`, name: nameFor(rng, nationality), nationality, age: rng.int(34, 64), role, rating, wage: staffWage(rating) };
}

/** Staff that come with a club when you take over. */
export function initStaff(s: GameState, rng: Rng) {
  const c = s.clubs[s.userClubId];
  const top = maxRatingFor(c.reputation);
  s.staff = {};
  s.recruitmentScouts=[];
  delete s.specialistMarket;
  delete s.directorRecruitment;
  delete s.staffOffice;
  s.staffPool=[];
  for (const { role } of ROLES) s.staff[role] = person(rng, s, role, Math.max(3, Math.min(top, Math.round(top - 4 + rng.normal(0, 2)))), c.country);
  ensureStaffContracts(s);
  refreshPool(s, rng);
}

/** Candidates on the market (refreshed each summer). */
export function refreshPool(s: GameState, rng: Rng) {
  const c = s.clubs[s.userClubId];
  const specialists=(s.staffPool??[]).filter(m=>isSpecialist(m.role));
  s.staffPool = [];
  for (const { role } of ROLES) for (let i = 0; i < 4; i++) s.staffPool.push(person(rng, s, role, Math.max(2, Math.min(20, Math.round(rng.normal(11, 4.5)))), rng.chance(0.5) ? c.country : undefined));
  s.staffPool.sort((a, b) => b.rating - a.rating);
  s.staffPool.unshift(...legendCandidates(s, staffWage)); // club legends first
  s.staffPool.push(...specialists);
  ensureSpecialistMarket(s);
}

/** Refresh independent former-player candidates without rerolling normal staff or consuming RNG. */
export function refreshIndependentLegendPool(s: GameState) {
  if (!s.experimentalIndependentRollover) return;
  s.staffPool=[...legendCandidates(s,staffWage),...(s.staffPool ?? []).filter(m=>!m.formerPlayerId)];
}

/** Effect multipliers from your staff (1 = neutral). */
export function staffRating(s: GameState, role: StaffRole) { return s.staff?.[role]?.rating ?? 10; }
export const developmentBoost = (s: GameState) => 0.85 + staffRating(s, 'coach') * 0.015; // 1 → 0.87, 20 → 1.15
export const recoveryBonus = (s: GameState) => (staffRating(s, 'fitness') - 10) * 0.12; // condition points per day
export const trainingInjuryFactor = (s: GameState) => (1.3 - staffRating(s, 'fitness') * 0.03)*(coachingPlanOf(s)?coachingFitnessFactor(s):1); // 20 → 0.7
export const injuryLengthFactor = (s: GameState) => 1.25 - staffRating(s, 'physio') * 0.025; // 20 → 0.75
export const scoutPerMatchday = (s: GameState) => 15 + staffRating(s, 'scout'); // 16–35 % a matchday
export const youthPotentialBonus = (s: GameState) => (staffRating(s, 'youth') - 10) * 1.6; // ±16 potential
export const moraleRecoveryChance = (s: GameState) => staffRating(s, 'assistant') / 40;

const STAFF_DAY = 86_400_000;
const contractDate = (s: GameState) => dateOf(s) || `${s.year}-07-01`;
function termEnds(date: string, years: number) {
  const d = new Date(date + 'T00:00:00Z');
  const month = d.getUTCMonth();
  d.setUTCFullYear(d.getUTCFullYear() + years);
  if (d.getUTCMonth() !== month) d.setUTCDate(0); // Feb 29 -> Feb 28
  return d.toISOString().slice(0,10);
}
export const staffOfferExpiry=(s:GameState,years:number)=>termEnds(contractDate(s),years);
export const employedStaff = (s: GameState): StaffMember[] => [...Object.values(s.staff ?? {}).filter((m): m is StaffMember=>!!m), ...(s.recruitmentScouts ?? [])];
export const staffContract = (s: GameState, m: StaffMember): StaffContract => m.contract ?? { signed: contractDate(s), expires: termEnds(contractDate(s), 2) };
/** Legacy careers receive two years of remaining security, without changing their wage or RNG. */
export function ensureStaffContracts(s: GameState) {
  for (const m of employedStaff(s)) m.contract ??= staffContract(s,m);
}
export const staffDaysLeft = (s: GameState, m: StaffMember) => Math.max(0,Math.round((Date.parse(staffContract(s,m).expires)-Date.parse(contractDate(s)))/STAFF_DAY));
export const terminationPayment = (s: GameState,m:StaffMember) => m.wage*Math.min(8,Math.ceil(staffDaysLeft(s,m)/7));
export const staffAskingWage = (m: StaffMember) => Math.max(m.wage,Math.round(staffWage(m.rating)*(1+staffRenewalPremium(m))));
function validateOffer(offer: StaffOffer, minimum: number): string|null {
  if(!Number.isInteger(offer.years)||offer.years<1||offer.years>3||!Number.isSafeInteger(offer.wage)||offer.wage<=0||offer.wage>minimum*2) return 'Choose valid staff contract terms.';
  if(offer.wage<minimum) return 'The staff member rejected the wage offer.';
  return null;
}
function signStaff(s:GameState,m:StaffMember,offer:StaffOffer): StaffMember {
  const signed=contractDate(s);
  return {...m,career:m.career?.clubId===s.userClubId?m.career:undefined,wage:offer.wage,contract:{signed,expires:termEnds(signed,offer.years)}};
}
export function renewStaff(s:GameState,id:string,offer:StaffOffer):string|null {
  const m=employedStaff(s).find(x=>x.id===id);
  if(!m)return 'That staff member is no longer employed.';
  const err=validateOffer(offer,staffAskingWage(m)); if(err)return err;
  const renewed=signStaff(s,m,offer);
  if(renewed.contract!.expires<=staffContract(s,m).expires)return 'The offer must extend the existing contract.';
  if(offer.wage>m.wage&&s.clubs[s.userClubId].balance<(offer.wage-m.wage)*8)return 'The club cannot afford the staff wage increase.';
  m.wage=renewed.wage;m.contract=renewed.contract;
  return null;
}
export interface StaffContractEvent { member: StaffMember; expired: boolean }
/** Process once per contract, independent of season schedules. Reports remain after scouts depart. */
export function progressStaffContracts(s:GameState,date=contractDate(s)):StaffContractEvent[] {
  ensureStaffContracts(s);
  const events:StaffContractEvent[]=[];
  for(const m of employedStaff(s)){
    const c=m.contract!;
    if(date>=c.expires){
      const chief=s.staff?.scout?.id===m.id;
      if(s.staff?.[m.role]?.id===m.id)delete s.staff[m.role];
      if(m.role==='directorOfFootball'&&s.directorRecruitment?.draft?.staffId===m.id)delete s.directorRecruitment.draft;
      if(s.staffOffice?.draft&&(s.staffOffice.draft.directorId===m.id||s.staffOffice.draft.memberId===m.id))delete s.staffOffice.draft;
      if(s.staffOffice?.authority?.directorId===m.id)delete s.staffOffice.authority;
      s.recruitmentScouts=s.recruitmentScouts?.filter(x=>x.id!==m.id);
      if(s.network)s.network.assignments=s.network.assignments.filter(a=>a.scoutId!==m.id&&!(chief&&!a.scoutId));
      endScoutObservations(s,m.id);endStaffCourses(s,m.id,date);
      // Expired employees are free agents. Avoid duplicate entries (including former-player candidates).
      if(!s.staffPool?.some(x=>x.id===m.id)){
        const {contract,career,...candidate}=m;
        (s.staffPool??=[]).push(candidate);
      }
      events.push({member:m,expired:true});
    }else if(!c.warned&&Date.parse(c.expires)-Date.parse(date)<=90*STAFF_DAY){
      c.warned=true;events.push({member:m,expired:false});
    }
  }
  return events;
}

/** A separate, deterministic market for optional jobs. No world RNG, nextId or wage changes. */
export function ensureSpecialistMarket(s:GameState,date=contractDate(s)){
  const c=s.clubs[s.userClubId];if(!c)return;
  const year=Number(date.slice(0,4))-(date.slice(5)< '07-01'?1:0);
  const key=c.id+':'+year;
  const versionedKey=key+':v4';
  if(s.specialistMarket===versionedKey)return;
  const upgradeV1=s.specialistMarket===key,upgradeV2=s.specialistMarket===key+':v2',upgradeV3=s.specialistMarket===key+':v3';
  const upgrade=upgradeV1||upgradeV2||upgradeV3;
  let hash=s.seed|0;for(const ch of key)hash=Math.imul(hash^ch.charCodeAt(0),16777619);
  const rng=createRng(hash);
  const pool=(s.staffPool??[]).filter(m=>upgrade||!isSpecialist(m.role));
  const hired=new Set(employedStaff(s).map(m=>m.id));
  for(const {role} of SPECIALISTS)for(let i=0;i<3;i++){
    const id=`specialist:${key}:${role}:${i}`;
    if(hired.has(id))continue;
    const nationality=generatedNationality(rng,rng.chance(0.5)?c.country:undefined);
    // At least one candidate is within reach of a modest club.
    const rating=Math.max(2,Math.min(i===0?maxRatingFor(c.reputation):20,Math.round(rng.normal(10,3))));
    const candidate={id,name:nameFor(rng,nationality),nationality,age:rng.int(34,64),role,rating,wage:staffWage(rating)};
    if((!upgrade||role==='recruitmentAnalyst'||((upgradeV1||upgradeV2)&&role==='technicalDirector')||(upgradeV1&&role==='directorOfFootball'))&&!pool.some(m=>m.id===id))pool.push(candidate);
  }
  s.staffPool=pool;s.specialistMarket=versionedKey;
}
/** Optional roles always add a modest benefit vs. an empty role. Their two stable specialties determine its strength. */
export function specialistSkills(m:StaffMember):Array<{label:string;rating:number}>{
  const role=SPECIALISTS.find(r=>r.role===m.role);
  return role?role.skills.map(label=>({label,rating:staffSkill(m,label)})):[];
}
function specialistQuality(s:GameState,role:SpecialistRole){
  const m=s.staff?.[role];
  if(!m)return 0;
  const skills=specialistSkills(m);
  return skills.reduce((n,v)=>n+v.rating,0)/Math.max(1,skills.length);
}
export const specialistDevelopmentBoost=(s:GameState,role:'attackingCoach'|'defensiveCoach'|'goalkeepingCoach')=>coachingPlanOf(s)?coachingDevelopmentFactor(s,role==='attackingCoach'?'attack':role==='defensiveCoach'?'defence':'goalkeeping'):1+specialistQuality(s,role)*0.005;
export function specialistDevelopmentFactors(s:GameState):Record<string,number>{
  const attack=specialistDevelopmentBoost(s,'attackingCoach'),defence=specialistDevelopmentBoost(s,'defensiveCoach');
  return {GK:specialistDevelopmentBoost(s,'goalkeepingCoach'),CB:defence,LB:defence,RB:defence,LWB:defence,RWB:defence,DM:defence,AM:attack,LM:attack,RM:attack,LW:attack,RW:attack,ST:attack,...(coachingPlanOf(s)?{CM:coachingDevelopmentFactor(s,'midfield')}:{})};
}
export const analystRehearsalFactor=(s:GameState)=>coachingPlanOf(s)?coachingRehearsalFactor(s):1+specialistQuality(s,'performanceAnalyst')*0.01;
export const scienceInjuryFactor=(s:GameState)=>1-specialistQuality(s,'sportsScientist')*0.005;
/** Optional specialists may be dismissed without having to appoint a replacement. */
export function dismissSpecialist(s:GameState,id:string):string|null{
  const m=employedStaff(s).find(x=>x.id===id&&isSpecialist(x.role));
  if(!m)return 'That staff member is no longer employed.';
  const c=s.clubs[s.userClubId],payoff=terminationPayment(s,m);
  if(c.balance<payoff)return 'The club cannot afford the termination payment.';
  c.balance-=payoff;if(s.ledger)s.ledger.expenses.staff+=payoff;
  if(s.staff?.[m.role]?.id===id)delete s.staff[m.role];
  endStaffCourses(s,id);
  if(m.role==='directorOfFootball'&&s.directorRecruitment?.draft?.staffId===id)delete s.directorRecruitment.draft;
  if(s.staffOffice?.draft&&(s.staffOffice.draft.directorId===id||s.staffOffice.draft.memberId===id))delete s.staffOffice.draft;
  if(s.staffOffice?.authority?.directorId===id)delete s.staffOffice.authority;
  return null;
}

export const staffWageBill = (s: GameState) => Object.values(s.staff ?? {}).reduce((a, m) => a + (m?.wage ?? 0), 0)+(s.recruitmentScouts??[]).reduce((n,m)=>n+m.wage,0);
export const maxRecruitmentScouts=(s:GameState)=>Math.max(1,Math.min(4,Math.floor((s.clubs[s.userClubId]?.reputation??0)/25)+1));
/** Stable specialties derived from the candidate identity, without advancing career RNG or migrating saves. */
export type ScoutSkill='current'|'potential'|'observation';
function staffSkill(m:StaffMember|undefined,skill:string):number{
  if(!m)return 10;
  let hash=2166136261;
  for(const c of m.id+':'+skill){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
  return Math.max(1,Math.min(20,m.rating+((hash>>>0)%7)-3));
}
export const scoutSkill=(m:StaffMember|undefined,skill:ScoutSkill)=>staffSkill(m,skill);
export const scoutFor=(s:GameState,id?:string)=>id?s.recruitmentScouts?.find(m=>m.id===id):s.staff?.scout;
export function hireRecruitmentScout(s:GameState,id:string,offer?:StaffOffer):string|null{
  const m=s.staffPool?.find(x=>x.id===id&&x.role==='scout'),c=s.clubs[s.userClubId];
  if(!m)return 'That candidate is no longer available.';
  if((s.recruitmentScouts??[]).length>=maxRecruitmentScouts(s))return 'The recruitment department has no vacant scout positions.';
  if(m.rating>maxRatingFor(c.reputation))return 'This scout wants a bigger club.';
  const terms=offer??{years:2,wage:m.wage};const err=validateOffer(terms,m.wage);if(err)return err;
  if(c.balance<terms.wage*8)return 'The club cannot afford another scout.';
  (s.recruitmentScouts??=[]).push(signStaff(s,m,terms));
  if(m.legend){const fans=fansOf(s);fans.mood=Math.min(100,fans.mood+4);}
  s.staffPool=s.staffPool!.filter(x=>x.id!==id);
  return null;
}
export function dismissRecruitmentScout(s:GameState,id:string):string|null{
  const m=s.recruitmentScouts?.find(x=>x.id===id),c=s.clubs[s.userClubId];
  if(!m)return 'That scout is no longer employed.';
  if(s.network?.assignments.some(a=>a.scoutId===id)||s.playerObservations?.active.some(a=>a.scoutId===id))return 'Recall this scout from their assignment first.';
  const payoff=terminationPayment(s,m);
  if(c.balance< payoff)return 'The club cannot afford the termination payment.';
  c.balance-=payoff;if(s.ledger)s.ledger.expenses.staff+=payoff;
  s.recruitmentScouts=s.recruitmentScouts!.filter(x=>x.id!==id);endStaffCourses(s,id);
  return null;
}

/** Hires a candidate, replacing whoever held the role (paid off with eight weeks' wages). */
export function hire(s: GameState, id: string, offer?:StaffOffer): string | null {
  const m = s.staffPool?.find((x) => x.id === id);
  if (!m) return 'That candidate is no longer available.';
  const c = s.clubs[s.userClubId];
  if (m.rating > maxRatingFor(c.reputation)) return `${m.name} wants a bigger club than ${c.name}.`;
  const old = s.staff?.[m.role];
  const terms=offer??{years:2,wage:m.wage};const err=validateOffer(terms,m.wage);if(err)return err;
  const payoff = old ? terminationPayment(s,old) : 0;
  if (c.balance < payoff) return `Paying off ${old!.name} (${Math.round(payoff / 1000)}k) would put the club in debt.`;
  if(terms.wage>(old?.wage??0)&&c.balance-payoff<(terms.wage-(old?.wage??0))*8)return 'The club cannot afford the staff wage increase.';
  c.balance -= payoff;
  if (payoff && s.ledger) s.ledger.expenses.staff += payoff;
  if(old&&old.id!==m.id){endStaffCourses(s,old.id);if(old.role==='scout')endScoutObservations(s,old.id);}
  (s.staff ??= {})[m.role] = signStaff(s,m,terms);
  if(m.role==='directorOfFootball'&&s.directorRecruitment?.draft)delete s.directorRecruitment.draft;
  if(s.staffOffice?.draft&&(s.staffOffice.draft.directorId===old?.id||s.staffOffice.draft.role===m.role))delete s.staffOffice.draft;
  if(s.staffOffice?.authority?.directorId===old?.id&&s.staffOffice?.authority)delete s.staffOffice.authority;
  if (m.legend) { const f = fansOf(s); f.mood = Math.min(100, f.mood + 4); f.notes = [`${m.name} returns to the club as ${ALL_STAFF_ROLES.find((r) => r.role === m.role)!.title.toLowerCase()}`, ...f.notes].slice(0, 6); }
  s.staffPool = s.staffPool!.filter((x) => x.id !== id);
  return null;
}
