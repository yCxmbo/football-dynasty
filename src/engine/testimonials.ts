import type { Fixture, GameState, RetiredPlayerArchive, Slot } from './types';
import { dateOf } from './windows';
import { asClub, isHuman } from './humans';

export interface TestimonialRecord {
  fixtureId: string;
  hostClubId: string;
  opponentId: string;
  date: string;
  status: 'scheduled'|'played'|'cancelled';
  score?: [number,number];
}
export interface TestimonialPlan { slotIndex:number; date:string; opponentId:string }
const DAY=86_400_000;
const effectiveTime=(f:Fixture)=>Date.parse(f.date)+(f.tv?.shift ?? 0)*DAY;
const involves=(f:Fixture,id:string)=>f.homeId===id || f.awayId===id;
const safeSlot=(s:GameState,slot:Slot,host:string,away:string)=>slot.entries.every(e=>
  s.comps[e.comp]?.kind==='league' && e.comp!==s.clubs[host]?.league && e.comp!==s.clubs[away]?.league);
const rested=(s:GameState,id:string,date:string,except?:string)=>!s.fixtures.some(f=>
  f.id!==except && involves(f,id) && Math.abs(effectiveTime(f)-Date.parse(date))<3*DAY);

/** Older retirement archives can also qualify from their recorded club service. */
export function canHostTestimonial(s:GameState,p:RetiredPlayerArchive):boolean {
  return !!s.experimentalIndependentRollover && (!!p.tributeClubIds?.includes(s.userClubId) ||
    p.independentCareer.filter(r=>r.clubId===s.userClubId).reduce((n,r)=>n+(Number.isFinite(r.apps)?r.apps:0),0)>=100);
}

/** Use an existing future league-only slot in which both clubs have no
 * scheduled round. This never inserts calendar slots, rewinds matchday,
 * consumes RNG or displaces competitive matches. */
export function planTestimonial(s:GameState,p:RetiredPlayerArchive):TestimonialPlan|undefined {
  const host=s.clubs[s.userClubId], date=dateOf(s);
  if (!s.experimentalIndependentRollover || !host?.league || !s.independentDomesticSeasons?.[host.league] ||
      !canHostTestimonial(s,p) || (p.testimonial && p.testimonial.status!=='cancelled') ||
      Object.keys(s.pendingLive ?? {}).length || !Number.isFinite(Date.parse(date)) ||
      !s.comps.friendly || s.fixtures.some(f=>f.testimonialFor && !f.result && f.homeId===host.id)) return undefined;
  const former=new Set(p.independentCareer.map(r=>r.clubId));
  const available=Object.values(s.clubs).filter(c=>c.id!==host.id && c.league && !c.reserve && !isHuman(s,c.id) &&
    s.independentDomesticSeasons?.[c.league] && (c.country===host.country || former.has(c.id)));
  const counts:Record<string,number>={};
  for (const q of Object.values(s.players)) if(q.squad==='First team') counts[q.clubId]=(counts[q.clubId]??0)+1;
  const opponents=available.filter(c=>(counts[c.id]??0)>=11).sort((a,b)=>
    Number(former.has(b.id))-Number(former.has(a.id)) || Math.abs(a.reputation-host.reputation)-Math.abs(b.reputation-host.reputation) || a.id.localeCompare(b.id)).slice(0,24);
  if ((counts[host.id]??0)<11) return undefined;
  const teams=new Set([host.id,...opponents.map(x=>x.id)]);
  const booked=new Map<string,number[]>();
  for(const f of s.fixtures) for(const id of [f.homeId,f.awayId]) if(teams.has(id)) {
    const times=booked.get(id) ?? []; times.push(effectiveTime(f)); booked.set(id,times);
  }
  const free=(id:string,date:string)=>!(booked.get(id)??[]).some(t=>Math.abs(t-Date.parse(date))<3*DAY);
  for (const slot of s.calendar) {
    const gap=(Date.parse(slot.date)-Date.parse(date))/DAY;
    if (slot.index<=s.matchday || gap<3 || gap>120 || !slot.entries.length || !free(host.id,slot.date)) continue;
    for (const away of opponents) if (safeSlot(s,slot,host.id,away.id) && free(away.id,slot.date)) {
      return {slotIndex:slot.index,date:slot.date,opponentId:away.id};
    }
  }
  return undefined;
}

function news(s:GameState,p:RetiredPlayerArchive,clubId:string,subject:string,body:string[]) {
  if (!isHuman(s,clubId)) return;
  asClub(s,clubId,()=>{
    s.inbox.unshift({id:`m${s.nextId++}`,category:'media',from:'Club media',date:dateOf(s),unread:true,
      playerId:p.playerId,subject,body,link:{screen:'player',id:p.playerId,label:'Retired player profile'}});
    if(s.inbox.length>80)s.inbox.length=80;
  });
}

/** One testimonial per retired player, with rescheduling after cancellation. */
export function scheduleTestimonial(s:GameState,playerId:string):boolean {
  const p=s.retiredPlayerArchive?.[playerId], plan=p && planTestimonial(s,p);
  if (!p || !plan) return false;
  const slot=s.calendar[plan.slotIndex-1];
  if (!slot || slot.date!==plan.date) return false;
  const fixtureId=`x${s.nextId++}`;
  const title=`Testimonial: ${p.name}`;
  let round=title;
  if(s.calendar.some(x=>x.entries.some(e=>e.comp==='friendly' && e.round===round))) round=`${title} (${fixtureId})`;
  const fixture:Fixture={id:fixtureId,comp:'friendly',round,matchday:slot.index,date:slot.date,
    homeId:s.userClubId,awayId:plan.opponentId,testimonialFor:p.playerId};
  slot.entries.push({comp:'friendly',round});
  s.fixtures.push(fixture);
  p.testimonial={fixtureId,hostClubId:fixture.homeId,opponentId:fixture.awayId,date:fixture.date,status:'scheduled'};
  news(s,p,fixture.homeId,'Testimonial arranged',[`The club will honour ${p.name} in a testimonial friendly on ${fixture.date}.`,'Active squads will play the match; the retired player is the guest of honour.']);
  return true;
}

/** Newly drawn fixtures, rollover schedules or TV shifts take priority.
 * Cancel only unplayed testimonials; the pre-existing competitive slot is
 * preserved and the archive can be used to arrange a new date. */
export function cancelConflictingTestimonials(s:GameState):number {
  if(!s.experimentalIndependentRollover || Object.keys(s.pendingLive ?? {}).length) return 0;
  let count=0;
  for(const f of s.fixtures.filter(f=>f.testimonialFor && !f.result && f.matchday>=s.matchday)) {
    const slot=s.calendar[f.matchday-1];
    const otherEntries=slot?.entries.filter(e=>e.comp!==f.comp || e.round!==f.round) ?? [];
    if(slot && safeSlot(s,{...slot,entries:otherEntries},f.homeId,f.awayId) &&
        rested(s,f.homeId,f.date,f.id) && rested(s,f.awayId,f.date,f.id)) continue;
    const p=s.retiredPlayerArchive?.[f.testimonialFor!];
    if (p?.testimonial?.fixtureId===f.id) {
      p.testimonial.status='cancelled';
      news(s,p,f.homeId,'Testimonial postponed',['A competitive scheduling conflict means the testimonial must be rearranged.']);
    }
    if(slot) slot.entries=otherEntries;
    s.fixtures=s.fixtures.filter(x=>x.id!==f.id);
    count++;
  }
  return count;
}

/** Sporting statistics, gate income and sharpness are not credited here.
 * The result is retained on the archive even if the calendar later changes. */
export function settleTestimonial(s:GameState,f:Fixture):RetiredPlayerArchive|undefined {
  if(!s.experimentalIndependentRollover || f.comp!=='friendly' || !f.testimonialFor || !f.result) return undefined;
  const p=s.retiredPlayerArchive?.[f.testimonialFor], rec=p?.testimonial;
  if(!p || !rec || rec.status!=='scheduled' || rec.fixtureId!==f.id || rec.hostClubId!==f.homeId || rec.opponentId!==f.awayId) return undefined;
  rec.status='played'; rec.date=f.date; rec.score=[...f.result.score];
  return p;
}
