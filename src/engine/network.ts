/* The scouting network: send scouts on assignments (a country, a league, or a brief such as "left-back under 23,
   under 10M") for a few weeks. Each week an assignment recommends the players who stood out, graded against your
   squad, and the scout's watching makes them partly known. Better chief scouts run more assignments and judge
   more accurately. */
import { pName } from './namesakes';
import { squadOf } from './index';
import { scoutFor,scoutSkill,staffRating } from './staff';
import { askingPrice } from './transfers';
import {recordScoutingIntel} from './scouting-intel';
import { dateOf } from './windows';
import { POS_GROUP } from './ratings';
import type { GameState, Player } from './types';
import {quoteCoverage,payCoverage,recordCoverage,playerScoutingCountry,countryFamiliarity,type AssignmentCoverage} from './scouting-coverage';

export type RecruitmentObjective='any'|'starter'|'prospect'|'depth';
export interface Brief { pos?: string; minAge?:number; maxAge?: number; maxPrice?: number; objective?:RecruitmentObjective }
export interface Assignment { id: string; kind: 'country' | 'league' | 'brief'; target?: string; brief?: Brief; scoutId?:string; from: string; until: string; last: string; found: number; coverage?:AssignmentCoverage }
export type Grade = 'A' | 'B' | 'C';
export interface Recommendation { playerId: string; date: string; assignmentId: string; grade: Grade; why: string; scoutName?:string; observed?:number }

const DAY = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso) + n * DAY).toISOString().slice(0, 10);
function hash(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

export const chiefAssignmentCapacity=(s:GameState)=>s.staff?.scout?2+Math.floor(staffRating(s,'scout')/8):0;
export const maxAssignments=(s:GameState)=>chiefAssignmentCapacity(s)+(s.recruitmentScouts??[]).length;
export const objectiveLabel=(v:RecruitmentObjective='any')=>({any:'Any recruitment need',starter:'Immediate starter',prospect:'Future prospect',depth:'Squad depth'}[v]);
export const assignments = (s: GameState) => (s.network ??= { assignments: [], recs: [], seq: 0 });

export function assignmentLabel(s: GameState, a: Assignment, nationName: (c: string) => string) {
  const scope=a.kind==='country'?nationName(a.target??''):a.kind==='league'?(s.world.leagues.find(l=>l.id===a.target)?.name??'league'):'';
  const b=a.brief??{};
  return [scope,b.pos??'Any position',b.minAge||b.maxAge?`${b.minAge??15}–${b.maxAge??40}`:'',b.maxPrice?`up to ${Math.round(b.maxPrice/1e5)/10}M`:'',b.objective&&b.objective!=='any'?objectiveLabel(b.objective):''].filter(Boolean).join(' · ');
}

/** Sends scouts on an assignment for `weeks` weeks. */
export function addAssignment(s: GameState, a: Pick<Assignment, 'kind' | 'target' | 'brief' | 'scoutId'>, weeks: number): string | null {
  const n = assignments(s);
  if (n.assignments.length >= maxAssignments(s)) return `Your scouts are all out. A better chief scout can run more assignments (you can run ${maxAssignments(s)}).`;
  if(!Number.isInteger(weeks)||weeks<1||weeks>52)return 'Choose a valid assignment duration.';
  if(a.scoutId&&(!scoutFor(s,a.scoutId)||n.assignments.some(x=>x.scoutId===a.scoutId)||s.playerObservations?.active.some(x=>x.scoutId===a.scoutId)))return 'This scout is not available for another assignment.';
  if(!a.scoutId&&n.assignments.filter(x=>!x.scoutId).length>=chiefAssignmentCapacity(s))return 'The chief scout has no free assignment slots.';
  if(a.kind==='country'&&!s.world.countries.some(c=>c.id===a.target))return 'Choose a valid scouting country.';
  if(a.kind==='league'&&!s.world.leagues.some(l=>l.id===a.target))return 'Choose a valid scouting league.';
  const b=a.brief;if(b&&((b.minAge!==undefined&&(!Number.isInteger(b.minAge)||b.minAge<15||b.minAge>40))||(b.maxAge!==undefined&&(!Number.isInteger(b.maxAge)||b.maxAge<15||b.maxAge>40))||(b.minAge??15)>(b.maxAge??40)||(b.maxPrice!==undefined&&(!Number.isFinite(b.maxPrice)||b.maxPrice<0))))return 'Choose valid age and price limits.';
  const quote=quoteCoverage(s,a,weeks);if(typeof quote==='string')return quote;
  const from = dateOf(s);
  if(quote)payCoverage(s,quote);
  n.assignments.push({ ...a, id: `as${++n.seq}`, from, until: addDays(from, weeks * 7), last: from, found: 0, ...(quote?{coverage:quote}:{}) });
  return null;
}
export function endAssignment(s: GameState, id: string) { const n = assignments(s); n.assignments = n.assignments.filter((a) => a.id !== id); }
export function dismiss(s: GameState, playerId: string) { const n = assignments(s); n.recs = n.recs.filter((r) => r.playerId !== playerId); }

function matches(s: GameState, a: Assignment, p: Player) {
  const b=a.brief??{};
  if(p.clubId===s.userClubId||(p.squad!=='First team'&&b.objective!=='prospect')||p.id.startsWith('nt-')||p.loan)return false;
  const club=s.clubs[p.clubId];
  if(a.coverage&&(a.coverage.clubId!==s.userClubId||!a.coverage.countries.includes(playerScoutingCountry(s,p)??'')))return false;
  if(a.kind==='country'&&!((club?club.country:'')===a.target||(!club&&p.nationality===a.target)))return false;
  if(a.kind==='league'&&club?.league!==a.target)return false;
  if(b.minAge&&p.age<b.minAge)return false;
  if (b.pos && p.pos !== b.pos) return false;
  if (b.maxAge && p.age > b.maxAge) return false;
  if (b.maxPrice!==undefined && b.maxPrice>0 && askingPrice(s, p) > b.maxPrice) return false;
  return true;
}

/** How your scout sees a player: true ability blurred by up to ±12 for a poor scout, ±3 for the best. */
function seen(s: GameState, p: Player, field: 'ability' | 'potential',scoutId?:string,managed=false) {
  const country=managed?playerScoutingCountry(s,p):undefined;
  const familiarity=country?countryFamiliarity(s,country):0;
  const err=(15-scoutSkill(scoutFor(s,scoutId),field==='ability'?'current':'potential')*.6)*(1-familiarity*.0045);
  const h = (hash(p.id + field + (scoutId??'scout')) % 1000) / 1000 - 0.5;
  return p[field] + h * 2 * err;
}

/** Grades a player against your squad at his position. */
export function judge(s: GameState, p: Player, scoutId?:string,managed=false): { grade: Grade; why: string } {
  const mine = squadOf(s, s.userClubId).filter((x) => x.squad === 'First team' && POS_GROUP[x.pos] === POS_GROUP[p.pos]).map((x) => x.ability).sort((a, b) => b - a);
  const bar = mine.length ? mine.slice(0, 2).reduce((a, b) => a + b, 0) / Math.min(2, mine.length) : 60;
  const ab = seen(s, p, 'ability',scoutId,managed), pot = seen(s, p, 'potential',scoutId,managed);
  if (ab >= bar + 4) return { grade: 'A', why: 'Would walk into our team.' };
  if (p.age <= 21 && pot >= bar + 8) return { grade: ab >= bar - 12 ? 'A' : 'B', why: 'A real prospect: could become a star here.' };
  if (ab >= bar - 4) return { grade: 'B', why: 'Would compete for a place.' };
  if (p.age <= 23 && pot >= bar) return { grade: 'B', why: 'One for the future.' };
  return { grade: 'C', why: 'Squad depth at best.' };
}

/** Daily: each assignment reports once a week with its best finds; finished assignments report and end.
    Returns a line per assignment that reported (for the inbox). */
export function scoutingNetworkDay(s: GameState): string[] {
  const n = s.network;
  if (!n?.assignments.length) return [];
  const today = dateOf(s), out: string[] = [];
  const known = new Set([...n.recs.map((r) => r.playerId), ...s.shortlist, ...s.scouting]);
  for (const a of [...n.assignments]) {
    if (Date.parse(today) - Date.parse(a.last) < 7 * DAY) continue;
    a.last = today;
    const pool = Object.values(s.players).filter((p) => !known.has(p.id) && matches(s, a, p));
    // the best of what the scout watched this week: a sample, then the highest-graded
    const scout=scoutFor(s,a.scoutId),observation=scoutSkill(scout,'observation'),objective=a.brief?.objective??'any';
    const sample=pool.filter(p=>hash(p.id+today+a.id)%4===0).map(p=>({p,j:judge(s,p,a.scoutId,!!a.coverage)})).filter(({p,j})=>objective==='starter'?j.why==='Would walk into our team.':objective==='prospect'?p.age<=23&&(j.why==='A real prospect: could become a star here.'||j.why==='One for the future.'):objective==='depth'?j.grade==='B'||j.grade==='C':true);
    const order: Record<Grade, number> = { A: 0, B: 1, C: 2 };
    const picks = sample.sort((x, y) => order[x.j.grade] - order[y.j.grade] || seen(s,y.p,objective==='prospect'?'potential':'ability',a.scoutId,!!a.coverage)-seen(s,x.p,objective==='prospect'?'potential':'ability',a.scoutId)).slice(0, 2).filter((x) => x.j.grade !== 'C' || a.found === 0);
    for (const { p, j } of picks) {
      const country=playerScoutingCountry(s,p);
      const observed=Math.min(85,Math.max(55,45+observation)+(a.coverage&&country?Math.floor(countryFamiliarity(s,country)/10):0));
      n.recs.unshift({ playerId: p.id, date: today, assignmentId: a.id, grade:j.grade,why:j.why,scoutName:scout?.name,observed });
      recordScoutingIntel(s,p,observed,'network',today);
      known.add(p.id);
      a.found++;
    }
    if(a.coverage){
      const visited=a.kind==='brief'?picks.flatMap(({p})=>{const country=playerScoutingCountry(s,p);return country?[country]:[];}):a.coverage.countries;
      recordCoverage(s,a.coverage,visited,observation);
    }
    if (picks.length) out.push(`${picks.map(({ p, j }) => `${pName(p)} (${p.pos}, ${p.age}, ${s.clubs[p.clubId]?.name ?? 'free agent'}): grade ${j.grade}`).join('; ')}.`);
    if (today >= a.until) endAssignment(s, a.id);
  }
  n.recs = n.recs.slice(0, 40);
  return out;
}
