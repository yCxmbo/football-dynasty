import { legendCandidates } from './legends';
import { fansOf } from './fans';
/* Your backroom staff. Each role is rated 1–20; 10 is neutral, better staff help, worse staff hurt.
   Coach: development. Fitness coach: recovery and training injuries. Physio: injury length.
   Chief scout: scouting speed. Youth coach: youth intake. Assistant: low morale recovers. */
import { nameFor } from './namepools';
import { generatedNationality } from './nations';
import type { Rng } from './rng';
import type { GameState } from './types';

export type StaffRole = 'assistant' | 'coach' | 'fitness' | 'physio' | 'scout' | 'youth';
export const ROLES: Array<{ role: StaffRole; title: string; effect: string }> = [
  { role: 'assistant', title: 'Assistant manager', effect: 'Unhappy players recover their morale sooner.' },
  { role: 'coach', title: 'First-team coach', effect: 'Players develop faster in training.' },
  { role: 'fitness', title: 'Fitness coach', effect: 'Faster recovery between matches, fewer training injuries.' },
  { role: 'physio', title: 'Physio', effect: 'Injured players return sooner.' },
  { role: 'scout', title: 'Chief scout', effect: 'Scouting reports fill in faster.' },
  { role: 'youth', title: 'Youth coach', effect: 'Better youngsters in the yearly intake.' },
];

export interface StaffMember { id: string; name: string; nationality: string; age: number; role: StaffRole; rating: number; wage: number; /** One of your club's legends, back on the staff. */ legend?: boolean; formerPlayerId?: string }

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
  for (const { role } of ROLES) s.staff[role] = person(rng, s, role, Math.max(3, Math.min(top, Math.round(top - 4 + rng.normal(0, 2)))), c.country);
  refreshPool(s, rng);
}

/** Candidates on the market (refreshed each summer). */
export function refreshPool(s: GameState, rng: Rng) {
  const c = s.clubs[s.userClubId];
  s.staffPool = [];
  for (const { role } of ROLES) for (let i = 0; i < 4; i++) s.staffPool.push(person(rng, s, role, Math.max(2, Math.min(20, Math.round(rng.normal(11, 4.5)))), rng.chance(0.5) ? c.country : undefined));
  s.staffPool.sort((a, b) => b.rating - a.rating);
  s.staffPool.unshift(...legendCandidates(s, staffWage)); // club legends first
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
export const trainingInjuryFactor = (s: GameState) => 1.3 - staffRating(s, 'fitness') * 0.03; // 20 → 0.7
export const injuryLengthFactor = (s: GameState) => 1.25 - staffRating(s, 'physio') * 0.025; // 20 → 0.75
export const scoutPerMatchday = (s: GameState) => 15 + staffRating(s, 'scout'); // 16–35 % a matchday
export const youthPotentialBonus = (s: GameState) => (staffRating(s, 'youth') - 10) * 1.6; // ±16 potential
export const moraleRecoveryChance = (s: GameState) => staffRating(s, 'assistant') / 40;

export const staffWageBill = (s: GameState) => Object.values(s.staff ?? {}).reduce((a, m) => a + (m?.wage ?? 0), 0)+(s.recruitmentScouts??[]).reduce((n,m)=>n+m.wage,0);
export const maxRecruitmentScouts=(s:GameState)=>Math.max(1,Math.min(4,Math.floor((s.clubs[s.userClubId]?.reputation??0)/25)+1));
/** Stable specialties derived from the candidate identity, without advancing career RNG or migrating saves. */
export type ScoutSkill='current'|'potential'|'observation';
export function scoutSkill(m:StaffMember|undefined,skill:ScoutSkill):number{
  if(!m)return 10;
  let hash=2166136261;
  for(const c of m.id+':'+skill){hash^=c.charCodeAt(0);hash=Math.imul(hash,16777619);}
  return Math.max(1,Math.min(20,m.rating+((hash>>>0)%7)-3));
}
export const scoutFor=(s:GameState,id?:string)=>id?s.recruitmentScouts?.find(m=>m.id===id):s.staff?.scout;
export function hireRecruitmentScout(s:GameState,id:string):string|null{
  const m=s.staffPool?.find(x=>x.id===id&&x.role==='scout'),c=s.clubs[s.userClubId];
  if(!m)return 'That candidate is no longer available.';
  if((s.recruitmentScouts??[]).length>=maxRecruitmentScouts(s))return 'The recruitment department has no vacant scout positions.';
  if(m.rating>maxRatingFor(c.reputation))return 'This scout wants a bigger club.';
  if(c.balance<m.wage*8)return 'The club cannot afford another scout.';
  (s.recruitmentScouts??=[]).push(m);
  if(m.legend){const fans=fansOf(s);fans.mood=Math.min(100,fans.mood+4);}
  s.staffPool=s.staffPool!.filter(x=>x.id!==id);
  return null;
}
export function dismissRecruitmentScout(s:GameState,id:string):string|null{
  const m=s.recruitmentScouts?.find(x=>x.id===id),c=s.clubs[s.userClubId];
  if(!m)return 'That scout is no longer employed.';
  if(s.network?.assignments.some(a=>a.scoutId===id))return 'Recall this scout from their assignment first.';
  const payoff=m.wage*8;
  if(c.balance< payoff)return 'The club cannot afford the termination payment.';
  c.balance-=payoff;if(s.ledger)s.ledger.expenses.staff+=payoff;
  s.recruitmentScouts=s.recruitmentScouts!.filter(x=>x.id!==id);
  return null;
}

/** Hires a candidate, replacing whoever held the role (paid off with eight weeks' wages). */
export function hire(s: GameState, id: string): string | null {
  const m = s.staffPool?.find((x) => x.id === id);
  if (!m) return 'That candidate is no longer available.';
  const c = s.clubs[s.userClubId];
  if (m.rating > maxRatingFor(c.reputation)) return `${m.name} wants a bigger club than ${c.name}.`;
  const old = s.staff?.[m.role];
  const payoff = old ? old.wage * 8 : 0;
  if (c.balance < payoff) return `Paying off ${old!.name} (${Math.round(payoff / 1000)}k) would put the club in debt.`;
  c.balance -= payoff;
  if (payoff && s.ledger) s.ledger.expenses.staff += payoff;
  (s.staff ??= {})[m.role] = m;
  if (m.legend) { const f = fansOf(s); f.mood = Math.min(100, f.mood + 4); f.notes = [`${m.name} returns to the club as ${ROLES.find((r) => r.role === m.role)!.title.toLowerCase()}`, ...f.notes].slice(0, 6); }
  s.staffPool = s.staffPool!.filter((x) => x.id !== id);
  return null;
}
