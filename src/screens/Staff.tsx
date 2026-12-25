import MetricCard from '../components/ui/MetricCard';
import { useState } from 'react';
import { FD } from '../ds';
import { nationName } from '../engine/nations';
import { ROLES, SPECIALISTS, ALL_STAFF_ROLES, isSpecialist, specialistSkills, specialistDevelopmentBoost, analystRehearsalFactor, scienceInjuryFactor, dismissSpecialist, developmentBoost, dismissRecruitmentScout,maxRecruitmentScouts,scoutSkill, staffContract, staffDaysLeft, terminationPayment, employedStaff, type StaffMember, injuryLengthFactor, maxRatingFor, moraleRecoveryChance, recoveryBonus, scoutPerMatchday, staffWageBill, youthPotentialBonus, type StaffRole } from '../engine/staff';
import type { GameState } from '../engine/types';
import { toCur } from '../store';
import { tr } from '../i18n';
import TacticalSelect from './TacticalSelect';
import {dateOf} from '../engine/windows';
import {staffDevelopmentOf,staffQualification,qualificationLabel,disciplineLabel,nextStaffCourse,staffCourseBlock,enrollStaffCourse,cancelStaffCourse,staffStudying,type CourseStatus} from '../engine/staff-development';
import {COACHING_AREAS,coachingPlanOf,coachingWorkload,coachingAreaQuality,eligibleCoaches,useSuggestedCoachingPlan,disableCoachingPlan,setCoachingAssignment} from '../engine/coaching-plan';
import {staffPersonality,personalityLabel,staffProfessionalReputation,staffCareerOf,staffCareerTrust,suggestedCareerGoal,careerGoalDeadline,promiseStaffCareerGoal,staffRenewalPremium,type CareerGoal} from '../engine/staff-career';
import {enableAIStaffMarket,aiStaffPayroll,aiStaffBudget,type AIStaffMove} from '../engine/ai-staff-market';
import {isHuman} from '../engine/humans';
import {staffTalkDesk,staffTalkMember,staffTalkBase,staffTalkBlock,staffTalkQuote,startStaffTalk,submitStaffTalkOffer,signStaffTalk,withdrawStaffTalk,type StaffTalkKind,type StaffTalkResult} from '../engine/staff-negotiations';
import {staffReviewsOf,staffReviewDaysUntil,staffReviewPreview,recordStaffReview} from '../engine/staff-reviews';
import {staffOfficeOf,staffAdvertFee,staffAdvertBlock,postStaffAdvert,setTechnicalMandate,technicalWageLimit,technicalAuthorityOf,setTechnicalAuthority,delegatedStaffBudget,type TechnicalAuthorityMode,prepareTechnicalDraft,technicalDraftBlock,discardTechnicalDraft,approveTechnicalDraft} from '../engine/staff-office';

function ScoutProfile({member}:{member:StaffMember}){return <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{(['current','potential','observation'] as const).map(skill=><span key={skill} title={tr(skill==='current'?'Judging current ability':skill==='potential'?'Judging potential':'Observation')}><small className="fd-muted">{tr(skill==='current'?'Judging current ability':skill==='potential'?'Judging potential':'Observation')}</small> <strong>{scoutSkill(member,skill)}/20</strong></span>)}</div>;}

function SpecialistProfile({member}:{member:StaffMember}){return <div style={{display:'flex',gap:10,flexWrap:'wrap'}}>{specialistSkills(member).map(skill=><span key={skill.label}><small className="fd-muted">{tr(skill.label)}</small> <strong>{skill.rating}/20</strong></span>)}</div>;}
const stars = (r: number) => Math.max(0.5, Math.round(r / 2) / 2);
const pct = (x: number) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)}%`;

/** What this rating does now, in words. */
function impact(g: GameState, role: StaffRole) {
  switch (role) {
    case 'coach': return `Development ${pct(developmentBoost(g) - 1)}`;
    case 'fitness': return tr("Recovery {0}{1} per day", { 0: recoveryBonus(g) >= 0 ? '+' : '', 1: recoveryBonus(g).toFixed(1) });
    case 'physio': return tr("Injury length {0}", { 0: pct(injuryLengthFactor(g) - 1) });
    case 'scout': return tr("{0}% knowledge a matchday", { 0: scoutPerMatchday(g) });
    case 'youth': return tr("Intake potential {0}{1}", { 0: youthPotentialBonus(g) >= 0 ? '+' : '', 1: Math.round(youthPotentialBonus(g)) });
    case 'assistant': return tr("{0}% weekly morale recovery", { 0: Math.round(moraleRecoveryChance(g) * 100) });
    case 'attackingCoach': case 'defensiveCoach': case 'goalkeepingCoach': return coachingPlanOf(g)?tr("Managed by coaching plan"):tr("Development {0}",{0:pct(specialistDevelopmentBoost(g,role)-1)});
    case 'performanceAnalyst': return coachingPlanOf(g)?tr("Managed by coaching plan"):tr("Rehearsal gain {0}",{0:pct(analystRehearsalFactor(g)-1)});
    case 'sportsScientist': return tr("Training injury risk {0}",{0:pct(scienceInjuryFactor(g)-1)});
    case 'directorOfFootball': return tr("Transfer proposal desk");
    case 'technicalDirector': return tr("Staff recruitment desk");
    case 'recruitmentAnalyst': return tr("Recruitment analysis");
  }
}

const COURSE_STATUS:Record<CourseStatus,string>={active:'Studying',completed:'Course completed',cancelled:'Course cancelled','staff-left':'Staff member left'};
function StaffDevelopmentPanel({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const desk=staffDevelopmentOf(g),active=desk?.active??[],history=desk?.archive??[],members=employedStaff(g);
  const [id,setId]=useState(''),[message,setMessage]=useState(''),[expanded,setExpanded]=useState(false);
  const candidates=members.filter(m=>!!nextStaffCourse(m)&&!staffStudying(g,m.id));
  const selected=candidates.find(m=>m.id===id)??candidates[0],quote=selected?nextStaffCourse(selected):undefined;
  const blocked=selected?staffCourseBlock(g,selected.id):undefined;
  const money=(n:number)=>FD.formatMoney(toCur(n,g.currency),g.currency);
  const roleTitle=(role:StaffRole)=>tr(ALL_STAFF_ROLES.find(r=>r.role===role)?.title??role);
  const execute=(action:(d:GameState)=>string|null,success:string)=>{let err:string|null=null;update(d=>{err=action(d);});setTimeout(()=>setMessage(err??success),0);};
  const progress=(from:string,to:string)=>Math.max(0,Math.min(100,Math.round((Date.parse(dateOf(g))-Date.parse(from))/Math.max(1,Date.parse(to)-Date.parse(from))*100)))||0;
  return <section className="pg-card" aria-labelledby="staff-development-heading">
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><h2 className="pg-h" id="staff-development-heading">{tr("Staff development and qualifications")}</h2><span className="fd-muted">{active.length}/2 · {tr("Active courses")}</span></div>
    <p className="hm-note">{tr("Fund a qualification course to improve an employee's rating by one point when completed, up to 20. Courses are paid upfront; cancellation or departure does not refund the fee.")}</p>
    <div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Staff member")}</th><th>{tr("Qualification")}</th><th>{tr("Rating")}</th><th>{tr("Development status")}</th></tr></thead><tbody>{members.map(m=><tr key={m.id}><td><strong>{m.name}</strong><div className="fd-muted">{roleTitle(m.role)}</div></td><td>{tr(qualificationLabel(staffQualification(m)))}</td><td>{m.rating}/20</td><td>{staffStudying(g,m.id)?tr("Studying"):nextStaffCourse(m)?tr("Eligible for next qualification"):tr("Highest qualification")}</td></tr>)}</tbody></table></div>
    <div className="net-form" style={{marginTop:12}}>
      <TacticalSelect label={tr("Staff member")} value={selected?.id??''} onChange={setId} options={candidates.length?candidates.map(m=>({value:m.id,label:m.name,detail:roleTitle(m.role)+' · '+tr(qualificationLabel(staffQualification(m)))})):[{value:'',label:tr("No eligible staff for courses")}]}/>
      {quote&&<div><strong>{tr(disciplineLabel(quote.discipline))}</strong><div className="fd-muted">{tr(qualificationLabel(quote.level))} · {quote.days} {tr("Days")} · {money(quote.cost)}</div></div>}
      <FD.Button size="sm" disabled={!selected||!!blocked} onClick={()=>selected&&execute(d=>enrollStaffCourse(d,selected.id),'Staff course enrolled')}>{tr("Enroll on course")}</FD.Button>
    </div>
    {blocked&&<p className="fd-warn">{tr(blocked)}</p>}{message&&<p className="hm-note" role="status">{tr(message)}</p>}
    <h3 className="pg-h" style={{marginTop:14}}>{tr("Active courses")}</h3>
    {active.length?active.map(c=><div key={c.id} className="pg-card" style={{marginTop:8}}><div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><strong>{c.memberName}</strong><div className="fd-muted">{tr(qualificationLabel(c.level))} · {tr("Completes")}: {c.due}</div></div><FD.Button size="sm" variant="secondary" onClick={()=>execute(d=>cancelStaffCourse(d,c.id),'Course cancelled')}>{tr("Cancel course")}</FD.Button></div><div className="recruit-knowledge"><span className="recruit-knowledge__track" aria-hidden="true"><span style={{width:progress(c.started,c.due)+'%'}}/></span><span>{progress(c.started,c.due)}%</span></div></div>):<p className="hm-note">{tr("No staff courses in progress.")}</p>}
    <h3 className="pg-h" style={{marginTop:14}}>{tr("Course history")}</h3>
    {history.length?<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Staff member")}</th><th>{tr("Qualification")}</th><th>{tr("Status")}</th><th>{tr("Rating")}</th><th>{tr("Cost")}</th></tr></thead><tbody>{history.slice(0,expanded?40:6).map(c=><tr key={c.id}><td>{c.memberName}</td><td>{tr(qualificationLabel(c.level))}</td><td>{tr(COURSE_STATUS[c.status])} · {c.finished}</td><td>{c.ratingBefore}{c.ratingAfter!==undefined?' → '+c.ratingAfter:''}</td><td>{money(c.cost)}</td></tr>)}</tbody></table></div>:<p className="hm-note">{tr("Completed and cancelled staff courses appear here.")}</p>}
    {history.length>6&&<FD.Button size="sm" variant="ghost" onClick={()=>setExpanded(v=>!v)}>{tr(expanded?'Show less':'Show all courses')}</FD.Button>}
    <p className="hm-note">{tr("Staff on a course retain their existing wage and provide 85% coaching-plan efficiency until completion.")}</p>
  </section>;
}

function StaffCareerPanel({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
 const members=employedStaff(g),[id,setId]=useState(''),[message,setMessage]=useState('');
 const m=members.find(x=>x.id===id)??members[0],career=m?staffCareerOf(g,m):undefined,goal=m?suggestedCareerGoal(g,m):undefined;
 const goalText=(x:CareerGoal)=>x.kind==='qualification'?tr("Complete {0}",{0:tr(qualificationLabel(x.target))}):x.kind==='security'?tr("Extend contract through {0}",{0:x.target}):tr("Reach weekly wage of {0}",{0:FD.formatMoney(toCur(x.target,g.currency),g.currency)});
 const execute=()=>{if(!m)return;let err:string|null=null;update(d=>{err=promiseStaffCareerGoal(d,m.id);});setTimeout(()=>setMessage(err??'Career commitment agreed'),0);};
 return <section className="pg-card" aria-labelledby="staff-career-heading">
  <h2 className="pg-h" id="staff-career-heading">{tr("Staff career ambitions")}</h2>
  <p className="hm-note">{tr("Agree optional career commitments. Fulfilling them builds trust; missed commitments can increase future renewal expectations. Existing wages never change automatically.")}</p>
  <TacticalSelect label={tr("Staff member")} value={m?.id??''} onChange={setId} options={members.length?members.map(x=>({value:x.id,label:x.name,detail:tr(personalityLabel(staffPersonality(x)))})):[{value:'',label:tr("No employed staff to review.")}]}/>
  {m&&<><div className="recruit-metrics" style={{marginTop:12}}><MetricCard label={tr("Personality")} value={tr(personalityLabel(staffPersonality(m)))}/><MetricCard label={tr("Professional reputation")} value={staffProfessionalReputation(m)+'/100'}/><MetricCard label={tr("Career trust")} value={staffCareerTrust(g,m)+'/100'}/><MetricCard label={tr("Renewal premium")} value={(staffRenewalPremium(m)*100).toFixed(2)+'%'}/></div>
  <p className="hm-note">{tr("Professional reputation reflects staff ability and qualifications.")}</p>
  {career?.active?<div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><strong>{goalText(career.active.goal)}</strong><div className="fd-muted">{tr("Deadline")}: {career.active.due}</div></div><span className="fd-tag">{tr("Career commitment active")}</span></div>:goal?<div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><strong>{goalText(goal)}</strong><div className="fd-muted">{tr("Deadline")}: {careerGoalDeadline(g,m,goal)}</div></div><FD.Button size="sm" onClick={execute}>{tr("Agree career commitment")}</FD.Button></div>:<p className="hm-note">{tr("No career commitment is currently available.")}</p>}
  {message&&<p className="hm-note" role="status">{tr(message)}</p>}
  {!!career?.history.length&&<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Career commitment")}</th><th>{tr("Status")}</th><th>{tr("Date")}</th></tr></thead><tbody>{career.history.map((h,i)=><tr key={i}><td>{goalText(h.goal)}</td><td className={h.status==='fulfilled'?'fd-ok':'fd-warn'}>{tr(h.status==='fulfilled'?'Staff career promise fulfilled':'Staff career promise missed')}</td><td>{h.finished}</td></tr>)}</tbody></table></div>}
  </>}
 </section>;
}

function StaffReviewPanel({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const [date,setDate]=useState(''),[message,setMessage]=useState('');
  const history=staffReviewsOf(g)?.history??[],remaining=staffReviewDaysUntil(g);
  const review=history.find(r=>r.date===date)??staffReviewPreview(g);
  const execute=()=>{let err:string|null=null;update(d=>{err=recordStaffReview(d);});setTimeout(()=>{setMessage(err??'Staff review recorded');setDate('');},0);};
  return <section className="pg-card" aria-labelledby="staff-review-heading">
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><h2 className="pg-h" id="staff-review-heading">{tr("Staff performance reviews")}</h2><FD.Button size="sm" disabled={remaining>0||!review.rows.length} onClick={execute}>{tr("Record staff review")}</FD.Button></div>
    <p className="hm-note">{tr("Review current responsibilities and retained evidence from the last 90 days. Ratings describe staff ability, not results caused by an individual employee.")}</p>
    <div className="net-form"><TacticalSelect label={tr("Review history")} value={history.some(r=>r.date===date)?date:''} onChange={setDate} options={[{value:'',label:tr("Current staff overview")},...history.map(r=>({value:r.date,label:r.date}))]}/><div className="fd-muted">{remaining?tr("Next review in {0} days",{0:remaining}):tr("Review available")}</div></div>
    {message&&<p className="hm-note" role="status">{tr(message)}</p>}
    <div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Staff member")}</th><th>{tr("Rating")}</th><th>{tr("Qualification")}</th><th>{tr("Workload and evidence")}</th><th>{tr("Contract")}</th></tr></thead><tbody>{review.rows.map(r=><tr key={r.memberId}>
      <td><strong>{r.name}</strong><div className="fd-muted">{tr(ALL_STAFF_ROLES.find(x=>x.role===r.role)?.title??r.role)}</div></td>
      <td>{r.rating}/20{r.ratingChange!==undefined&&<div className={r.ratingChange>0?'fd-ok':'fd-muted'}>{r.ratingChange>0?'+':''}{r.ratingChange} {tr("Since previous review")}</div>}</td>
      <td>{tr(qualificationLabel(r.qualification))}{r.studying&&<div className="fd-muted">{tr("Studying")}</div>}{r.coursesCompleted>0&&<div>{tr("{0} courses completed",{0:r.coursesCompleted})}</div>}</td>
      <td>{r.coaching&&<div className={r.coaching.load>r.coaching.capacity?'fd-warn':'fd-muted'}>{r.coaching.load}/{r.coaching.capacity} · {r.coaching.efficiency}% {tr("Efficiency")}{r.coaching.load>r.coaching.capacity&&<div>{tr("Overloaded")}</div>}</div>}{r.scouting&&<><div>{tr("{0} active assignments",{0:r.scouting.active})}</div><div>{tr("{0} observed matches",{0:r.scouting.observedMatches})} · {tr("{0} completed observation reports",{0:r.scouting.completedReports})}</div></>}{!r.coaching&&!r.scouting?'—':null}</td>
      <td>{r.contractDays} {tr("Days")}<div>{FD.formatMoney(toCur(r.wage,g.currency),g.currency)}{tr("/wk")}</div>{r.contractDays<=90&&<div className="fd-warn">{tr("Contract expires soon")}</div>}</td>
    </tr>)}</tbody></table></div>
  </section>;
}

function CoachingAssignments({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const plan=coachingPlanOf(g),work=coachingWorkload(g);
  const [message,setMessage]=useState('');
  const assign=(area:typeof COACHING_AREAS[number]['id'],id:string)=>{let err:string|null=null;update(d=>{err=setCoachingAssignment(d,area,id);});setTimeout(()=>setMessage(err??''),0);};
  return <section className="pg-card" aria-labelledby="coaching-plan-heading">
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><h2 className="pg-h" id="coaching-plan-heading">{tr("Coaching responsibilities")}</h2><span className={plan?'fd-ok':'fd-muted'}>{tr(plan?'Manual coaching plan':'Automatic coaching')}</span></div>
    <p className="hm-note">{tr("Allocate six coaching areas to eligible staff. A coach who exceeds their workload capacity provides reduced benefits to every assigned area.")}</p>
    {!plan?<><p className="hm-note">{tr("Automatic coaching preserves the existing staff effects. Enable a plan to manage responsibilities and workload.")}</p><FD.Button size="sm" onClick={()=>update(useSuggestedCoachingPlan)}>{tr("Enable coaching plan")}</FD.Button></>:<>
      <div className="pg-row" style={{justifyContent:'flex-start',flexWrap:'wrap',gap:8}}><FD.Button size="sm" variant="secondary" onClick={()=>update(useSuggestedCoachingPlan)}>{tr("Recommend assignments")}</FD.Button><FD.Button size="sm" variant="ghost" onClick={()=>update(disableCoachingPlan)}>{tr("Return to automatic coaching")}</FD.Button></div>
      <div className="net-form" style={{marginTop:12}}>{COACHING_AREAS.map(a=>{
        const members=eligibleCoaches(g,a.id),selected=members.some(m=>m.id===plan.assignments[a.id])?plan.assignments[a.id]!:'';
        return <div key={a.id}><TacticalSelect label={tr(a.label)} value={selected} onChange={id=>assign(a.id,id)} options={[{value:'',label:tr("Unassigned")},...members.map(m=>({value:m.id,label:m.name,detail:tr(ALL_STAFF_ROLES.find(r=>r.role===m.role)?.title??m.role)+' · '+m.rating+'/20'}))]}/>
          <p className="hm-note" style={{margin:'4px 0'}}>{tr("Effective coaching quality")}: <strong>{coachingAreaQuality(g,a.id).toFixed(1)}/20</strong></p></div>;
      })}</div>
      {message&&<p className="fd-warn" role="status">{tr(message)}</p>}
      <h3 className="pg-h" style={{marginTop:14}}>{tr("Coaching workload")}</h3>
      <div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Staff member")}</th><th>{tr("Assigned responsibilities")}</th><th>{tr("Workload")}</th><th>{tr("Efficiency")}</th></tr></thead><tbody>{work.map(w=><tr key={w.member.id}><td><strong>{w.member.name}</strong><div className="fd-muted">{tr(ALL_STAFF_ROLES.find(r=>r.role===w.member.role)?.title??w.member.role)}</div></td><td>{w.areas.map(id=>tr(COACHING_AREAS.find(a=>a.id===id)!.label)).join(' · ')||'—'}</td><td className={w.load>w.capacity?'fd-warn':'fd-muted'}>{w.load}/{w.capacity} · {tr(w.load>w.capacity?'Overloaded':w.load===w.capacity?'At capacity':'Available')}</td><td>{Math.round(w.efficiency*100)}%{staffStudying(g,w.member.id)&&<div className="fd-muted">{tr("Studying")}</div>}</td></tr>)}</tbody></table></div>
      <p className="hm-note">{tr("Development, fitness injury prevention and opposition rehearsal use effective coaching quality. Staff wages and contracts are unchanged.")}</p>
    </>}
  </section>;
}

function AIStaffMarketPanel({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const [clubId,setClubId]=useState(''),[message,setMessage]=useState('');
  if(!g.experimentalIndependentRollover||!g.independentDomesticSeasons)return null;
  const market=g.aiStaffMarket;
  const teams=Object.values(g.clubs).filter(c=>!!market?.clubs[c.id]&&!isHuman(g,c.id)).sort((a,b)=>a.name.localeCompare(b.name));
  const selected=teams.find(c=>c.id===clubId)??teams[0],dept=selected?market?.clubs[selected.id]:undefined;
  const money=(n:number)=>FD.formatMoney(toCur(n,g.currency),g.currency);
  const roleTitle=(role:StaffRole)=>tr(ALL_STAFF_ROLES.find(r=>r.role===role)?.title??role);
  const labels:Record<AIStaffMove['kind'],string>={hired:'Staff hired',renewed:'Staff renewed',released:'Staff released',retired:'Staff retired',developed:'Staff developed'};
  return <section className="pg-card" aria-labelledby="ai-staff-market-title">
    <h2 className="pg-h" id="ai-staff-market-title">{tr("AI club staff market")}</h2>
    {!market?<><p className="hm-note">{tr("Experimental: enable simulated AI coaches, scouts and physios. Their wages replace part of existing AI staff costs. This changes future independent-career simulations and cannot be disabled for this save.")}</p><FD.Button size="sm" onClick={()=>{if(window.confirm(tr("Enable the experimental AI staff market for this career?"))){let err:string|null=null;update(d=>{err=enableAIStaffMarket(d);});setTimeout(()=>setMessage(err??''),0);}}}>{tr("Enable AI staff market")}</FD.Button>{message&&<p role="status">{tr(message)}</p>}</>:<>
      <p className="hm-note">{tr("AI clubs review contracts and vacancies weekly. The shared AI candidate pool is separate from your club's staff market.")}</p>
      <div className="recruit-metrics"><MetricCard label={tr("AI staff departments")} value={teams.length}/><MetricCard label={tr("Available AI staff")} value={market.freeAgents.length}/><MetricCard label={tr("Last review")} value={market.lastReview}/></div>
      <TacticalSelect label={tr("Club")} value={selected?.id??''} onChange={setClubId} options={teams.length?teams.map(c=>({value:c.id,label:c.name})): [{value:'',label:tr("No AI staff departments")}]} />
      {selected&&dept&&<><p className="hm-note">{tr("Weekly wage")} · {money(aiStaffPayroll(g,selected.id))} / {money(aiStaffBudget(selected))}</p><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Role")}</th><th>{tr("Staff member")}</th><th>{tr("Rating")}</th><th>{tr("Weekly wage")}</th><th>{tr("Expires")}</th></tr></thead><tbody>{dept.members.map(m=><tr key={m.id}><td>{roleTitle(m.role)}</td><td>{m.name} · {m.age}</td><td>{m.rating}/20<div className="fd-muted">{tr("Professional reputation")}: {staffProfessionalReputation(m)}/100</div></td><td>{money(m.wage)}</td><td>{m.contract.expires}</td></tr>)}</tbody></table></div></>}
      <h3 className="pg-h" style={{marginTop:12}}>{tr("Recent AI staff movements")}</h3>
      {market.history.length?<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Date")}</th><th>{tr("Club")}</th><th>{tr("Staff member")}</th><th>{tr("Action")}</th></tr></thead><tbody>{market.history.slice(0,12).map((m,i)=><tr key={i}><td>{m.date}</td><td>{g.clubs[m.clubId]?.name??m.clubId}</td><td>{m.name} · {roleTitle(m.role)}</td><td>{tr(labels[m.kind])}</td></tr>)}</tbody></table></div>:<p className="hm-note">{tr("No AI staff movements yet.")}</p>}
    </>}
  </section>;
}
export default function Staff({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [role, setRole] = useState<StaffRole>('coach');
  const [note, setNote] = useState('');
  const [talkNote,setTalkNote]=useState('');
  const [years, setYears] = useState(2);
  const [wagePercent, setWagePercent] = useState(100);
  const club = g.clubs[g.userClubId];
  const top = maxRatingFor(club.reputation);
  const cur = g.currency;
  const money = (n: number) => FD.formatMoney(toCur(n, cur), cur);
  const pool = (g.staffPool ?? []).filter((m) => m.role === role);
  const current = g.staff?.[role];
  const scouts=g.recruitmentScouts??[],capacity=maxRecruitmentScouts(g);
  const specialists=SPECIALISTS.filter(r=>g.staff?.[r.role]).length;
  const office=staffOfficeOf(g),td=g.staff?.technicalDirector,draft=office?.draft;
  const authority=technicalAuthorityOf(g),delegatedBudget=delegatedStaffBudget(g);
  const authorityModes:ReadonlyArray<{id:TechnicalAuthorityMode;label:string}>=[{id:'approval',label:'Manager approval'},{id:'renewals',label:'Delegate renewals'},{id:'vacancies',label:'Delegate essential hires'},{id:'both',label:'Delegate both'}];
  const draftMember=draft?(draft.kind==='hire'?g.staffPool?.find(m=>m.id===draft.memberId):g.staff?.[draft.role]):undefined;
  const draftBlocked=draft?technicalDraftBlock(g,draft):undefined;
  const roleTitle=(v:StaffRole)=>tr(ALL_STAFF_ROLES.find(r=>r.role===v)?.title??v);
  const expiring=employedStaff(g).filter(m=>staffDaysLeft(g,m)<=90).length;
  const contractInfo=(m:StaffMember)=><><div>{staffContract(g,m).expires}</div>{staffDaysLeft(g,m)<=90&&<span className="fd-warn">{tr("Contract expires soon")}</span>}</>;
  const execute=(action:(d:GameState)=>string|null,success='Offer accepted')=>{let err:string|null=null;update(d=>{err=action(d);});setTimeout(()=>setNote(err??success),0);};
  const talks=staffTalkDesk(g),active=talks?.active,talkMember=active?staffTalkMember(g,active):undefined,talkBlock=active?staffTalkBlock(g,active):undefined;
  const lastRound=active?.rounds[active.rounds.length-1],base=talkMember&&active?staffTalkBase(talkMember,active.kind):0;
  const executeTalk=(action:(d:GameState)=>string|null,success:string)=>{let err:string|null=null;update(d=>{err=action(d);});setTimeout(()=>setTalkNote(err??success),0);};
  const openTalk=(m:StaffMember,kind:StaffTalkKind)=>{executeTalk(d=>startStaffTalk(d,m.id,kind),'Staff talks opened');setTimeout(()=>document.getElementById('staff-talks')?.scrollIntoView({block:'start'}),0);};
  const renewal=(m:StaffMember)=><FD.Button size="sm" variant="ghost" onClick={()=>openTalk(m,'renew')}>{tr("Negotiate renewal")}</FD.Button>;
  const outcomes:Record<StaffTalkResult['status'],string>={signed:'Contract signed',walked:'Staff member walked away',withdrawn:'Talks withdrawn',expired:'Talks expired'};
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <div>
        <h1 className="pg-title">{tr("Staff")}</h1>
        <p className="hm-note" style={{ margin: 0 }}>{tr("Staff wages ")}{money(staffWageBill(g))}{tr(" a week. Rated 1–20: 10 is average, better staff help and weaker ones hold the club back. ")}{club.name}{tr(" can attract staff rated up to ")}{top}.</p>
      </div>

      {note&&<p className={(['Offer accepted','Staff talks opened','Staff offer reviewed','Contract signed','Talks withdrawn','Staff member dismissed','Job advertisement posted','Staff responsibilities updated','Staff proposal ready'].includes(note))?'fd-muted':'fd-warn'} role="status">{tr(note)}</p>}
      <div className="recruit-metrics"><MetricCard label={tr("Staff")} value={Object.values(g.staff??{}).filter(Boolean).length+scouts.length}/><MetricCard label={tr("Recruitment scouts")} value={scouts.length+'/'+capacity} tone="teal"/><MetricCard label={tr("Staff wages per week")} value={money(staffWageBill(g))}/><MetricCard label={tr("Contracts expiring within 90 days")} value={expiring}/><MetricCard label={tr("Specialist positions")} value={specialists+'/'+SPECIALISTS.length}/></div>
      <CoachingAssignments g={g} update={update}/>
      <StaffDevelopmentPanel g={g} update={update}/>
      <StaffReviewPanel g={g} update={update}/>
      <StaffCareerPanel g={g} update={update}/>
      <AIStaffMarketPanel g={g} update={update}/>
      <section className="pg-card" id="staff-talks" aria-labelledby="staff-talk-title">
        <h2 className="pg-h" id="staff-talk-title">{tr("Staff contract negotiations")}</h2>
        <p className="hm-note">{tr("Open talks with an employee or candidate. You may make up to three offers; agreed terms require a separate signature. Talks expire after seven days or before the current contract expires.")}</p>
        {talkNote&&<p className="hm-note" role="status">{tr(talkNote)}</p>}
        {active?<div style={{border:'1px solid var(--border)',borderRadius:8,padding:12,marginBottom:12}}>
          <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><strong>{active.memberName} · {tr(active.kind==='renew'?'Renew contract':active.kind==='scout'?'Hire as scout':'Hire')}</strong><span className="fd-muted">{tr("Deadline")}: {active.expires}</span></div>
          {talkMember&&<p className="hm-note">{tr(personalityLabel(staffPersonality(talkMember)))} · {tr("Offer rounds remaining")}: {active.agreed?0:3-active.rounds.length} · {tr("Weekly wage")}: {money(base)}{tr("/wk")}</p>}
          {talkBlock&&<p className="fd-warn" role="status">{tr(talkBlock)}</p>}
          {active.rounds.length>0&&<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Round")}</th><th>{tr("Offer")}</th><th>{tr("Response")}</th></tr></thead><tbody>{active.rounds.map((r,i)=><tr key={i}><td>{i+1}</td><td>{money(r.offer.wage)}{tr("/wk")} · {tr("{0} yr",{0:r.offer.years})}</td><td>{tr(r.status==='accepted'?'Offer accepted':r.status==='counter'?'Staff counteroffer':'Offer rejected')}{r.counter&&<div>{money(r.counter.wage)}{tr("/wk")} · {tr("{0} yr",{0:r.counter.years})}</div>}</td></tr>)}</tbody></table></div>}
          {active.agreed?<div style={{marginTop:12}}><p className="fd-ok">{tr("Terms agreed. Sign the contract to complete this appointment or renewal.")}</p><FD.Button disabled={!!talkBlock} onClick={()=>{if(window.confirm(tr("Sign the agreed staff contract?")))executeTalk(signStaffTalk,'Contract signed');}}>{tr("Sign staff contract")}</FD.Button></div>:null}
          <div className="pg-row" style={{justifyContent:'flex-start',gap:8,flexWrap:'wrap',marginTop:10}}>
            {!active.agreed&&lastRound?.counter&&<FD.Button size="sm" variant="secondary" disabled={!!talkBlock} onClick={()=>executeTalk(d=>submitStaffTalkOffer(d,lastRound.counter!),'Staff offer reviewed')}>{tr("Match counteroffer")}</FD.Button>}
            <FD.Button size="sm" variant="ghost" onClick={()=>{update(withdrawStaffTalk);setTalkNote('Talks withdrawn');}}>{tr("End staff talks")}</FD.Button>
          </div>
        </div>:<p className="hm-note">{tr("No active staff talks. Select a candidate or an employee below.")}</p>}
        {active&&!active.agreed&&<div style={{display:'flex',flexWrap:'wrap',gap:18}}>
          <div><div className="fd-muted">{tr("Contract length")}</div><div style={{display:'flex',gap:4}}>{[1,2,3].map(n=><FD.Button key={n} size="sm" variant={years===n?'primary':'secondary'} onClick={()=>setYears(n)}>{tr("{0} yr",{0:n})}</FD.Button>)}</div></div>
          <div><div className="fd-muted">{tr("Offer as share of asking wage")}</div><div style={{display:'flex',gap:4,flexWrap:'wrap'}}>{[80,90,95,100,105,110,120].map(n=><FD.Button key={n} size="sm" variant={wagePercent===n?'primary':'secondary'} onClick={()=>setWagePercent(n)}>{n}%</FD.Button>)}</div></div>
        </div>}
        {active&&talkMember&&!active.agreed&&<div className="pg-row" style={{marginTop:12,justifyContent:'flex-start',flexWrap:'wrap'}}><strong>{money(Math.round(base*wagePercent/100))}{tr("/wk")} · {tr("{0} yr",{0:years})}</strong><FD.Button disabled={!!talkBlock||!staffTalkQuote(g,active,years)} onClick={()=>executeTalk(d=>submitStaffTalkOffer(d,{years,wage:Math.round(base*wagePercent/100)}),'Staff offer reviewed')}>{tr("Submit staff offer")}</FD.Button></div>}
        {!!talks?.history.length&&<><h3 className="pg-h" style={{marginTop:14}}>{tr("Staff negotiation history")}</h3><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Date")}</th><th>{tr("Staff member")}</th><th>{tr("Status")}</th><th>{tr("Round")}</th></tr></thead><tbody>{talks.history.slice(0,6).map((h,i)=><tr key={i}><td>{h.date}</td><td>{h.memberName}</td><td>{tr(outcomes[h.status])}</td><td>{h.rounds}{h.lastOffer&&<div className="fd-muted">{money(h.lastOffer.wage)}{tr("/wk")} · {tr("{0} yr",{0:h.lastOffer.years})}</div>}</td></tr>)}</tbody></table></div></>}
      </section>
      {[{title:"Department heads",roles:ROLES},{title:"Specialist positions",roles:SPECIALISTS}].map(group=><section className="pg-card" key={group.title}>
        <h2 className="pg-h">{tr(group.title)}</h2>
        {group.roles===SPECIALISTS&&<p className="hm-note">{tr("Optional specialists add targeted training and preparation benefits. Vacant positions have no extra wage cost.")}</p>}
        <div className="fd-table-wrap"><table className="fd-mini staff-table"><thead><tr><th>{tr("Role")}</th><th>{tr("Name")}</th><th>{tr("Rating")}</th><th>{tr("Effect now")}</th><th className="fd-num">{tr("Wage")}</th><th>{tr("Expires")}</th><th>{tr("Contract")}</th></tr></thead><tbody>
          {group.roles.map((r) => {
            const m = g.staff?.[r.role];
            return (
              <tr key={r.role} className={r.role === role ? 'is-on' : undefined} onClick={() => { setRole(r.role); setNote(''); }} style={{ cursor: 'pointer' }}>
                <td><button type="button" className="pg-link" aria-pressed={r.role===role} onClick={()=>{setRole(r.role);setNote('');}}><strong>{tr(r.title)}</strong></button><div className="fd-muted" style={{ fontSize: 12 }}>{tr(r.effect)}</div></td>
                <td>{m ? <>{m.name}{m.legend ? <span className="fd-tag fd-tag--gold" style={{ marginLeft: 6 }}>{tr("Club legend")}</span> : null}<div className="fd-muted" style={{ fontSize: 12 }}>{nationName(m.nationality)} · {m.age}</div>{isSpecialist(r.role)&&<SpecialistProfile member={m}/>}</> : <span className="fd-muted">{tr("Vacant")}</span>}</td>
                <td>{m ? <span title={`${m.rating}/20`}><FD.StarRating value={stars(m.rating)} size={13} /> <span className="fd-muted">{m.rating}</span></span> : '—'}</td>
                <td className="fd-muted">{!m&&isSpecialist(r.role)?'—':impact(g, r.role)}</td>
                <td className="fd-num">{m ? money(m.wage) : '—'}</td><td>{m?contractInfo(m):'—'}</td><td>{m?renewal(m):null}{m&&isSpecialist(r.role)&&<FD.Button size="sm" variant="ghost" onClick={()=>{if(window.confirm(tr("Dismiss this staff member for {0}?",{0:money(terminationPayment(g,m))})))execute(d=>dismissSpecialist(d,m.id),'Staff member dismissed');}}>{tr("Dismiss")}</FD.Button>}</td>
              </tr>
            );
          })}
        </tbody></table></div>
      </section>)}
      <section className="pg-card"><div className="pg-row"><h2 className="pg-h">{tr("Recruitment department")}</h2><button type="button" className="pg-link" onClick={()=>{setRole('scout');setNote('');}}>{tr("Find scouts")}</button></div>
        {g.staff?.scout&&<div className="pg-row"><div><strong>{g.staff.scout.name}</strong><div className="fd-muted">{tr("Chief scout")}</div><ScoutProfile member={g.staff.scout}/></div><strong>{money(g.staff.scout.wage)}{tr("/wk")}</strong></div>}
        {scouts.map(m=><div key={m.id} className="pg-row" style={{borderTop:'1px solid var(--border)',padding:'12px 0'}}><div><strong>{m.name}</strong><div className="fd-muted">{g.network?.assignments.some(a=>a.scoutId===m.id)?tr("On assignment"):tr("Available for assignment")} · {nationName(m.nationality)}</div><ScoutProfile member={m}/></div><div><strong>{money(m.wage)}{tr("/wk")}</strong>{contractInfo(m)}{renewal(m)}<FD.Button size="sm" variant="ghost" onClick={()=>{if(window.confirm(tr("Dismiss this scout for {0}?",{0:money(terminationPayment(g,m))})))execute(d=>dismissRecruitmentScout(d,m.id),'Staff member dismissed');}}>{tr("Dismiss")}</FD.Button></div></div>)}
        {!scouts.length&&<p className="hm-note">{tr("Hire additional scouts to run independent recruitment assignments.")}</p>}
      </section>

      <section className="pg-card" aria-labelledby="staff-office-title">
        <h2 className="pg-h" id="staff-office-title">{tr("Staff recruitment desk")}</h2>
        <TacticalSelect label={tr("Staff position")} value={role} onChange={v=>{setRole(v as StaffRole);setNote('');}} options={ALL_STAFF_ROLES.map(r=>({value:r.role,label:tr(r.title)}))}/>
        <div className="pg-row" style={{margin:'12px 0',flexWrap:'wrap'}}>
          <div><strong>{tr("Job advertisement")}</strong><p className="hm-note">{tr("Advertise a staff position for seven days to attract new applicants.")}</p></div>
          {office?.advert?<div><strong>{roleTitle(office.advert.role)}</strong><div className="fd-muted">{tr("Closes")} · {office.advert.closes}</div></div>:<FD.Button variant="secondary" disabled={!!staffAdvertBlock(g,role)} onClick={()=>{if(window.confirm(tr("Post a job advertisement for {0}?",{0:money(staffAdvertFee(g))})))execute(d=>postStaffAdvert(d,role),'Job advertisement posted');}}>{tr("Advertise position")} · {money(staffAdvertFee(g))}</FD.Button>}
        </div>
        {!office?.advert&&staffAdvertBlock(g,role)&&<p className="hm-note">{tr(staffAdvertBlock(g,role))}</p>}
        <div style={{borderTop:'1px solid var(--border)',paddingTop:12}}>
          <h3 className="pg-h">{tr("Technical director")}{td?' · '+td.name:''}</h3>
          {!td?<p className="hm-note">{tr("Appoint a technical director for staff hiring and renewal recommendations.")} <button className="pg-link" onClick={()=>setRole('technicalDirector')}>{tr("Find staff")}</button></p>:<>
            <p className="hm-note">{tr("Weekly reviews cover essential vacancies and expiring contracts. Automatic decisions are optional and limited by your authority.")}</p>
            <div style={{display:'flex',gap:16,flexWrap:'wrap',marginBottom:12}}>
              <div><div className="fd-label">{tr("Staff responsibility")}</div><div style={{display:'flex',gap:4}}>{[false,true].map(weekly=><FD.Button key={String(weekly)} size="sm" variant={!!office?.weekly===weekly?'primary':'secondary'} onClick={()=>execute(d=>setTechnicalMandate(d,weekly,office?.wageShare??25),'Staff responsibilities updated')}>{tr(weekly?'Weekly proposals':'On request')}</FD.Button>)}</div></div>
              <div><div className="fd-label">{tr("Maximum weekly wage increase")} · {money(technicalWageLimit(g))}</div><div style={{display:'flex',gap:4}}>{([10,25,50] as const).map(share=><FD.Button key={share} size="sm" variant={(office?.wageShare??25)===share?'primary':'secondary'} onClick={()=>execute(d=>setTechnicalMandate(d,!!office?.weekly,share),'Staff responsibilities updated')}>{share}%</FD.Button>)}</div><p className="hm-note">{tr("Share of the current staff payroll")}</p></div>
            </div>
            <div className="net-form" style={{marginBottom:12}}>
              <TacticalSelect label={tr("Decision authority")} value={authority?.mode??'approval'} onChange={v=>execute(d=>setTechnicalAuthority(d,v as TechnicalAuthorityMode),'Staff responsibilities updated')} options={authorityModes.map(x=>({value:x.id,label:tr(x.label)}))}/>
              {authority&&<div>
                <div className="fd-label">{tr("Rolling 30-day weekly wage increase")}</div>
                <strong>{money(delegatedBudget.used)} / {money(delegatedBudget.limit)}{tr("/wk")}</strong>
                <div className="fd-muted">{tr("Remaining delegated authority")}: {money(delegatedBudget.remaining)}{tr("/wk")}</div>
                {!office?.weekly&&<span className="fd-warn">{tr("Delegation paused")}</span>}
              </div>}
            </div>
            {authority&&<p className="hm-note">{tr("Automatic actions require four weeks of projected staff payroll in cash. Existing proposals still need approval; selecting authority again captures the current wage limit.")}</p>}
            {draft?<div style={{border:'1px solid var(--border)',borderRadius:8,padding:12}}>
              <strong>{tr("Awaiting manager approval")} · {draft.kind==='hire'?tr("Hire"):tr("Renew contract")}</strong>
              <p>{draftMember?.name??tr("Unavailable candidate")} · {roleTitle(draft.role)} · {draftMember?.rating??'—'}/20</p>
              <div className="recruit-metrics"><MetricCard label={tr("Weekly wage")} value={money(draft.offer.wage)}/><MetricCard label={tr("Contract length")} value={tr("{0} yr",{0:draft.offer.years})}/></div>
              {draftBlocked&&<p className="fd-warn">{tr(draftBlocked)}</p>}
              <div className="pg-row"><FD.Button disabled={!!draftBlocked} onClick={()=>execute(approveTechnicalDraft)}>{tr("Approve staff proposal")}</FD.Button><FD.Button variant="secondary" onClick={()=>update(discardTechnicalDraft)}>{tr("Discard proposal")}</FD.Button></div>
            </div>:<FD.Button disabled={role==='technicalDirector'} onClick={()=>execute(d=>prepareTechnicalDraft(d,role),'Staff proposal ready')}>{tr("Request staff proposal")} · {roleTitle(role)}</FD.Button>}
          </>}
          {!!office?.delegatedHistory?.length&&<><h3 className="pg-h" style={{marginTop:14}}>{tr("Delegated staff action history")}</h3><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Date")}</th><th>{tr("Staff member")}</th><th>{tr("Contract")}</th><th>{tr("Weekly wage")}</th><th>{tr("Weekly wage increase")}</th></tr></thead><tbody>{office.delegatedHistory.map((a,i)=><tr key={a.date+':'+i}><td>{a.date}</td><td><strong>{a.memberName}</strong><div className="fd-muted">{roleTitle(a.role)}</div></td><td>{tr(a.kind==='hire'?'Hire':'Renew contract')}</td><td>{money(a.wage)}</td><td>{money(a.increase)}</td></tr>)}</tbody></table></div></>}
          {office?.lastResult&&<p className="hm-note">{tr("Last approved staff proposal")}: {office.lastResult.memberName} · {tr(office.lastResult.kind==='hire'?'Hire':'Renew contract')} · {office.lastResult.date}</p>}
        </div>
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Candidates · ")}{tr(ALL_STAFF_ROLES.find((r) => r.role === role)!.title)}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>
          {current ? tr("Hiring replaces {0} with a termination payment of {1}.", { 0: current.name, 1: money(terminationPayment(g,current)) }) : tr("The role is vacant.")} New candidates come onto the market each summer.
        </p>

        {pool.length ? (
          <div className="fd-table-wrap"><table className="fd-mini"><tbody>
            {pool.map((m) => (
              <tr key={m.id}>
                <td>{m.name}<div className="fd-muted">{tr(personalityLabel(staffPersonality(m)))} · {tr("Professional reputation")} {staffProfessionalReputation(m)}/100</div>{m.legend ? <span className="fd-tag fd-tag--gold" style={{ marginLeft: 6 }} title={tr("A club legend: the fans will love it")}>{tr("Club legend")}</span> : null}<div className="fd-muted" style={{ fontSize: 12 }}>{nationName(m.nationality)} · {m.age}</div></td>
                <td><FD.StarRating value={stars(m.rating)} size={13} /> <span className="fd-muted">{m.rating}</span>{role==='scout'&&<ScoutProfile member={m}/>}{isSpecialist(role)&&<SpecialistProfile member={m}/>}</td>
                <td className="fd-num">{money(m.wage)}{tr("/wk")}</td>
                <td style={{ textAlign: 'right' }}>
                  {m.rating > top ? <span className="fd-muted">{tr("Wants a bigger club")}</span>
                    : <FD.Button size="sm" variant={current && m.rating <= current.rating ? 'ghost' : 'primary'} onClick={()=>openTalk(m,'hire')}>{tr(role==='scout'&&current?'Negotiate chief scout replacement':'Negotiate appointment')}</FD.Button>}
                  {role==='scout'&&m.rating<=top&&<FD.Button size="sm" variant="secondary" disabled={scouts.length>=capacity} onClick={()=>openTalk(m,'scout')}>{tr("Negotiate scout appointment")}</FD.Button>}
                </td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <p className="hm-note">{tr("No candidates for this role until the summer.")}</p>}
      </section>
    </div>
  );
}
