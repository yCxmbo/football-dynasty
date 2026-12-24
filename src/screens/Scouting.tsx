import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { FD } from '../ds';
import TacticalSelect from './TacticalSelect';
import { addAssignment, assignmentLabel, assignments, dismiss, endAssignment, maxAssignments,chiefAssignmentCapacity,objectiveLabel, type RecruitmentObjective,type Assignment } from '../engine/network';
import { nationName } from '../engine/nations';
import { formatDate } from '../engine/fixtures';
import {dateOf} from '../engine/windows';
import { fromCur } from '../store';
import { startScouting } from '../engine/transfers';
import { bidsFor } from './shared-transfers';
import { scoutFor,scoutPerMatchday,scoutSkill } from '../engine/staff';
import { MAX_SCOUTING, clubName, knowledgeOf, respondToBid, stopScouting, toggleShortlist, toggleTransferList, windowOpen } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { toCur } from '../store';
import type { Screen } from './shared';
import { PlayerRow, PlayerTable, WindowBanner } from './Transfers';
import { tr, trMsg } from '../i18n';
import { directorOf, directorCandidates, directorLimits, DEFAULT_MANDATE, setDirectorMandate, prepareDirectorDraft, directorDraftBlock, discardDirectorDraft, submitDirectorDraft, type DirectorShare, type DirectorMandate } from '../engine/director-recruitment';
import MetricCard from '../components/ui/MetricCard';
import {squadNeeds,recruitmentRanking,type NeedPriority} from '../engine/recruitment-analysis';
import {recruitmentMeetingPlanOf,setRecruitmentMeetingSchedule,setRecruitmentPriority,recordRecruitmentMeeting,recruitmentPriority,RECRUITMENT_POSITIONS,type MeetingInterval,type RecruitmentPriority,type RecruitmentPosition} from '../engine/recruitment-meetings';
import {projectSquad,projectionNeeds,type PlanningHorizon,type DepartureReason} from '../engine/recruitment-planning';
import {coverageOf,configureCoverage,coveredCountries,coverageLabel,countryFamiliarity,quoteCoverage,type CoverageScope} from '../engine/scouting-coverage';
import {observationDesk,observationTargets,availableObservationScouts,startObservation,recallObservation,observationSummary,type ObservationCount,type PlayerObservation,type ObservationStatus} from '../engine/player-observations';
import {scoutingFreshness} from '../engine/scouting-intel';

export default function Scouting({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const scouting = g.scouting.map((id) => g.players[id]).filter(Boolean);
  const shortlist = g.shortlist.map((id) => g.players[id]).filter((p) => p && p.clubId !== g.userClubId);
  const listed = g.transferListed.map((id) => g.players[id]).filter((p) => p && p.clubId === g.userClubId);
  const bids = bidsFor(g);
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}><div><h1 className="pg-title">{tr("Scouting")}</h1><p className="pg-sub">{tr("Your scouts can follow ")}{MAX_SCOUTING}{tr(" players at a time. Each matchday adds ")}{scoutPerMatchday(g)}% knowledge (your chief scout is rated {g.staff?.scout?.rating ?? 10}/20); at 100% you get a full report.</p></div><FD.Button variant="secondary" icon="transfers" onClick={() => go('transfers')}>{tr("Player search")}</FD.Button></div>
      <WindowBanner g={g} />
      <div className="recruit-metrics">
        <MetricCard label={tr("Scouting")} value={`${scouting.length}/${MAX_SCOUTING}`} tone="teal" />
        <MetricCard label={tr("Shortlist")} value={shortlist.length} />
        <MetricCard label={tr("Bids for your players")} value={bids.length} tone={bids.length ? "warning" : "default"} />
        <MetricCard label={tr("Your transfer list")} value={listed.length} />
      </div>
      <RecruitmentAnalysis g={g} go={go}/>
      <RecruitmentMeeting g={g} go={go} update={update}/>
      <DirectorDesk g={g} go={go} update={update}/>
      <ScoutingCoveragePanel g={g} update={update}/>
      <Network g={g} go={go} update={update} />
      <ObservationDeskPanel g={g} go={go} update={update}/>
      <section>
        <h2 className="pg-h">{tr("Scouting")} · {scouting.length}/{MAX_SCOUTING}</h2>
        {scouting.length ? <div className="pg-card sc-list">{scouting.map((p) => (
          <div key={p.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{p.pos} · {p.age} · {clubName(g, p.clubId)}</span>
            <span className="recruit-knowledge"><span className="recruit-knowledge__track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, knowledgeOf(g, p)))}%` }} /></span><span>{knowledgeOf(g, p)}%</span></span>
            <FD.Button size="sm" variant="ghost" onClick={() => update((d) => stopScouting(d, p.id))}>{tr("Stop")}</FD.Button>
          </div>))}</div> : <div className="pg-card hm-note">{tr("Nobody is being scouted. Open a player from Transfers and choose “Scout”.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Shortlist")}</h2>
        {shortlist.length ? <PlayerTable>{shortlist.map((p) => (
          <PlayerRow key={p.id} g={g} p={p} go={go}>
            <span className="pg-row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
              <FD.Button size="sm" variant="ghost" onClick={() => update((d) => toggleShortlist(d, p.id))}>{tr("Remove")}</FD.Button>
              <FD.Button size="sm" variant="secondary" disabled={!windowOpen(g)} onClick={() => go('offer', p.id)}>{tr("Offer")}</FD.Button>
            </span>
          </PlayerRow>))}</PlayerTable> : <div className="pg-card hm-note">{tr("Your shortlist is empty.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Bids for your players")}</h2>
        {bids.length ? <div className="pg-card sc-list">{bids.map(({ b, p }) => (
          <div key={b.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{g.clubs[b.fromClubId].name} offer</span>
            <strong><FD.Money amount={toCur(b.fee, g.currency)} currency={g.currency} /></strong>
            <span className="fd-muted">value <FD.Money amount={toCur(p.value, g.currency)} currency={g.currency} /></span>
            <span className="pg-row"><FD.Button size="sm" variant="ghost" onClick={() => update((d) => respondToBid(d, b.id, false))}>{tr("Reject")}</FD.Button><FD.Button size="sm" onClick={() => update((d) => respondToBid(d, b.id, true))}>{tr("Accept")}</FD.Button></span>
          </div>))}</div> : <div className="pg-card hm-note">{tr("No open bids. Transfer-list players to attract offers.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Your transfer list")}</h2>
        {listed.length ? <div className="pg-card sc-list">{listed.map((p) => (
          <div key={p.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{p.pos} · {p.age}</span>
            <span className="fd-muted">value <FD.Money amount={toCur(p.value, g.currency)} currency={g.currency} /></span>
            <FD.Button size="sm" variant="ghost" onClick={() => update((d) => toggleTransferList(d, p.id))}>{tr("Remove from list")}</FD.Button>
          </div>))}</div> : <div className="pg-card hm-note">{tr("No players listed. Use “Transfer list” on a player's profile.")}</div>}
      </section>
    </div>
  );
}

const NEED_LABEL:Record<NeedPriority|'outside',string>={urgent:'Urgent',cover:'Needs depth',stable:'Covered',outside:'Outside current shape'};
function RecruitmentAnalysis({g,go}:{g:GameState;go:(s:Screen,id?:string)=>void}){
  const [position,setPosition]=useState('all'),[affordable,setAffordable]=useState(false),[expanded,setExpanded]=useState(false);
  const analyst=g.staff?.recruitmentAnalyst,needs=squadNeeds(g);
  const rank=analyst?recruitmentRanking(g,directorCandidates(g),needs):[];
  const options=[{value:'all',label:tr("All positions")},...[...new Set([...needs.map(n=>n.position),...rank.map(r=>r.position)])].map(p=>({value:p,label:p}))];
  const active=options.some(o=>o.value===position)?position:'all';
  const rows=rank.filter(r=>(active==='all'||r.position===active)&&(!affordable||r.affordable));
  const money=(n:number)=>FD.formatMoney(toCur(n,g.currency),g.currency);
  return <section className="pg-card" aria-labelledby="recruitment-analysis-heading">
    <div className="pg-row" style={{justifyContent:'space-between'}}><div><h2 className="pg-h" id="recruitment-analysis-heading">{tr("Recruitment analysis")}</h2><p className="hm-note">{tr("Squad coverage by primary position in the active base formation. Each player counts once; target depth is two players per starting slot.")}</p></div><FD.Button size="sm" variant="secondary" onClick={()=>go('staff')}>{tr("Staff")}</FD.Button></div>
    <div className="recruit-metrics"><MetricCard label={tr("Urgent positions")} value={needs.filter(n=>n.priority==='urgent').length} tone={needs.some(n=>n.priority==='urgent')?'warning':'default'}/><MetricCard label={tr("Positions needing depth")} value={needs.filter(n=>n.priority==='cover').length}/><MetricCard label={tr("Players at risk of leaving")} value={needs.reduce((n,r)=>n+r.departures,0)}/></div>
    <div className="fd-table-wrap" style={{margin:'12px 0'}}><table className="fd-mini"><thead><tr><th>{tr("Position")}</th><th>{tr("Starting slots")}</th><th>{tr("Squad depth")}</th><th>{tr("Secure depth")}</th><th>{tr("At risk")}</th><th>{tr("Recruitment need")}</th></tr></thead><tbody>{needs.map(n=><tr key={n.position}><td><strong>{n.position}</strong></td><td>{n.starters}</td><td>{n.depth}/{n.target}</td><td>{n.secure}/{n.target}</td><td>{n.departures}</td><td><span className={n.priority==='urgent'?'fd-warn':n.priority==='stable'?'fd-ok':'fd-muted'}>{tr(NEED_LABEL[n.priority])}</span></td></tr>)}</tbody></table></div>
    <p className="hm-note">{tr("Secure depth excludes loans, expiring contracts, pre-contract departures and announced retirements.")}</p>
    <div style={{borderTop:'1px solid var(--border)',paddingTop:12}}>
      <h3 className="pg-h">{tr("Known target comparison")}{analyst?' · '+analyst.name:''}</h3>
      {!analyst?<p className="hm-note">{tr("Hire a recruitment analyst to compare known targets and inform the director of football’s weekly proposals.")}</p>:<>
        <p className="hm-note">{tr("Fit estimates use scouting ranges, squad need, estimated costs and recorded average rating after five appearances. Up to 60 eligible targets with at least 60% knowledge; no automatic offers.")}</p>
        <div className="pg-row" style={{justifyContent:'flex-start',gap:10,flexWrap:'wrap'}}><TacticalSelect label={tr("Position")} value={active} onChange={v=>{setPosition(v);setExpanded(false);}} options={options}/><FD.Button size="sm" variant={affordable?'primary':'secondary'} onClick={()=>setAffordable(v=>!v)}>{tr("Affordable only")}</FD.Button></div>
        {rows.length?<><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("Recruitment need")}</th><th>{tr("Fit estimate")}</th><th>{tr("Current ability range")}</th><th>{tr("Potential range")}</th><th>{tr("Scouting knowledge")}</th><th>{tr("Appearances")}</th><th>{tr("Average rating")}</th><th>{tr("Estimated upfront cost")}</th><th>{tr("Weekly wage")}</th><th>{tr("Affordability")}</th></tr></thead><tbody>{rows.slice(0,expanded?60:12).map(r=><tr key={r.playerId}><td><button className="pg-link" onClick={()=>go('player',r.playerId)}>{pName(g.players[r.playerId])}</button><div className="fd-muted">{r.position} · {r.age}</div></td><td>{tr(NEED_LABEL[r.need])}</td><td><strong>{r.score}/100</strong></td><td>{r.abilityRange.join('–')}</td><td>{r.potentialRange.join('–')}</td><td>{r.knowledge}%</td><td>{r.apps}</td><td>{r.averageRating?.toFixed(2)??'—'}</td><td>{money(r.fee+r.agentFee)}</td><td>{money(r.wage)}</td><td className={r.affordable?'fd-ok':'fd-warn'}>{tr(r.affordable?'Within budget':'Over budget')}</td></tr>)}</tbody></table></div>{rows.length>12&&<FD.Button size="sm" variant="ghost" onClick={()=>setExpanded(v=>!v)}>{tr(expanded?'Show less':'Show all targets')}</FD.Button>}</>:<p className="hm-note">{tr("No eligible targets match these filters. Scout or shortlist more players.")}</p>}
      </>}
    </div>
  </section>;
}

const HORIZON_LABEL:Record<PlanningHorizon,string>={0:'Current season',1:'Next season',2:'In two seasons'};
const DEPARTURE_LABEL:Record<DepartureReason,string>={loan:'Loan return','pre-contract':'Pre-contract departure',retirement:'Announced retirement',contract:'Contract expiry'};
function RecruitmentMeeting({g,go,update}:{g:GameState;go:(s:Screen,id?:string)=>void;update:(fn:(d:GameState)=>void)=>void}){
  const plan=recruitmentMeetingPlanOf(g),horizon=plan?.horizon??1,interval=plan?.interval??0;
  const [position,setPosition]=useState<RecruitmentPosition>('CB'),[recordDate,setRecordDate]=useState(''),[message,setMessage]=useState('');
  const schedule=(days:MeetingInterval,h:PlanningHorizon)=>update(d=>{setRecruitmentMeetingSchedule(d,days,h);});
  const previous=plan?.history.find(m=>m.date===recordDate)??plan?.history[0];
  const priorityLabels:Record<RecruitmentPriority,string>={normal:'Standard priority',high:'Priority recruitment',avoid:'Exclude from automatic proposals'};
  const forecasts=([0,1,2] as const).map(h=>projectSquad(g,h));
  const projection=forecasts[horizon],brief=projectionNeeds(projection);
  const gaps=projection.lines.filter(l=>l.priority!=='stable');
  const ranked=recruitmentRanking(g,directorCandidates(g),brief);
  const attendees=[g.staff?.scout,g.staff?.directorOfFootball,g.staff?.recruitmentAnalyst].filter(m=>!!m);
  const positions=forecasts[0].lines.map(l=>l.position);
  return <section className="pg-card" aria-labelledby="recruitment-meeting-heading">
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div><h2 className="pg-h" id="recruitment-meeting-heading">{tr("Recruitment meeting")}</h2><p className="hm-note">{tr("Review squad succession and agree recruitment priorities before making offers.")}</p></div><FD.Button size="sm" variant="secondary" onClick={()=>go('transfers')}>{tr("Player search")}</FD.Button></div>
    <p className="hm-note">{tr("Staff attending")}: {attendees.map(m=>m!.name).join(' · ')||'—'}</p>
    <div className="net-form" style={{margin:'12px 0'}}>
      <TacticalSelect label={tr("Meeting schedule")} value={String(interval)} onChange={v=>schedule(Number(v) as MeetingInterval,horizon)} options={[{value:'0',label:tr("On request")},{value:'7',label:tr("Every 7 days")},{value:'30',label:tr("Every 30 days")}]}/>
      <div><div className="fd-muted">{tr("Next recruitment meeting")}</div><strong>{plan?.nextDate?formatDate(plan.nextDate):'—'}</strong></div>
      <FD.Button size="sm" disabled={plan?.history[0]?.date===dateOf(g)} onClick={()=>{let recorded=false;update(d=>{recorded=!!recordRecruitmentMeeting(d);});setTimeout(()=>{setMessage(recorded?'Recruitment meeting recorded':'A recruitment meeting has already been recorded today.');if(recorded)setRecordDate('');},0);}}>{tr("Record meeting now")}</FD.Button>
    </div>
    {message&&<p className="hm-note" role="status">{tr(message)}</p>}
    <h3 className="pg-h">{tr("Saved recruitment priorities")}</h3>
    <p className="hm-note">{tr("Priorities use players' primary positions. The director ranks high-priority targets first and skips excluded positions when preparing automatic proposals. Manual offers remain available.")}</p>
    <div className="net-form">
      <TacticalSelect label={tr("Position")} value={position} onChange={v=>setPosition(v as RecruitmentPosition)} options={RECRUITMENT_POSITIONS.map(pos=>({value:pos,label:pos}))}/>
      <TacticalSelect label={tr("Recruitment priority")} value={recruitmentPriority(g,position)} onChange={v=>update(d=>{setRecruitmentPriority(d,position,v as RecruitmentPriority);})} options={(['normal','high','avoid'] as const).map(p=>({value:p,label:tr(priorityLabels[p])}))}/>
    </div>
    <div className="pg-row" style={{margin:'10px 0',flexWrap:'wrap',justifyContent:'flex-start'}}>
      {RECRUITMENT_POSITIONS.filter(pos=>recruitmentPriority(g,pos)!=='normal').map(pos=><button key={pos} type="button" className="pg-link" onClick={()=>setPosition(pos)}>{pos} · {tr(priorityLabels[recruitmentPriority(g,pos)])}</button>)}
      {!Object.keys(plan?.priorities??{}).length&&<span className="fd-muted">{tr("All positions have standard priority.")}</span>}
    </div>
    {previous&&<div style={{margin:'12px 0'}}><h3 className="pg-h">{tr("Meeting history")}</h3>
      <TacticalSelect label={tr("Meeting record")} value={previous.date} onChange={setRecordDate} options={(plan?.history??[]).map(r=>({value:r.date,label:formatDate(r.date)+' · '+r.year}))}/>
      <p className="hm-note">{tr("Staff attending")}: {previous.attendees.join(' · ')||'—'} · {tr("Projected departures")}: {previous.departures}</p>
      <p className="hm-note">{tr("Saved recruitment priorities")}: {RECRUITMENT_POSITIONS.filter(pos=>previous.priorities[pos]).map(pos=>pos+' · '+tr(priorityLabels[previous.priorities[pos]!])).join(' / ')||tr("All positions have standard priority.")}</p>
      <div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Position")}</th><th>{tr("Squad depth")}</th><th>{tr("Recruitment need")}</th><th>{tr("Recruitment priority")}</th></tr></thead><tbody>{previous.lines.map(l=><tr key={l.position}><td>{l.position}</td><td>{l.coverage}/{l.target}</td><td>{tr(NEED_LABEL[l.priority])}</td><td>{tr(priorityLabels[previous.priorities[l.position as RecruitmentPosition]??'normal'])}</td></tr>)}</tbody></table></div>
    </div>}
    <h3 className="pg-h">{tr("Succession outlook")}</h3>
    <p className="hm-note">{tr("Each player fills one slot. Primary, natural and accomplished positions qualify; starters are allocated first. Future seasons assume no renewals, loan extensions, promotions or new signings.")}</p>
    <div className="fd-table-wrap" style={{margin:'12px 0'}}><table className="fd-mini"><thead><tr><th>{tr("Position")}</th>{forecasts.map(p=><th key={p.horizon}>{tr(HORIZON_LABEL[p.horizon])} · {p.year}</th>)}</tr></thead><tbody>{positions.map(pos=><tr key={pos}><td><strong>{pos}</strong></td>{forecasts.map(p=>{const line=p.lines.find(l=>l.position===pos)!;return <td key={p.horizon}><strong className={line.priority==='urgent'?'fd-warn':line.priority==='stable'?'fd-ok':undefined}>{line.coverage}/{line.target}</strong><div className="fd-muted">{tr(NEED_LABEL[line.priority])}</div></td>;})}</tr>)}</tbody></table></div>
    <TacticalSelect label={tr("Planning horizon")} value={String(horizon)} onChange={v=>schedule(interval,Number(v) as PlanningHorizon)} options={([0,1,2] as const).map(h=>({value:String(h),label:tr(HORIZON_LABEL[h])+' · '+forecasts[h].year}))}/>
    <h3 className="pg-h" style={{marginTop:14}}>{tr("Meeting agenda")} · {projection.year}</h3>
    <p className="hm-note">{tr("Starting coverage")}: {projection.slots.filter(s=>s.starter&&s.playerId).length}/11 · {tr("Secondary-position cover")}: {projection.slots.filter(s=>s.playerId&&s.secondary).length}</p>
    {gaps.length?<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Position")}</th><th>{tr("Recruitment need")}</th><th>{tr("Squad depth")}</th><th>{tr("Suggested target")}</th><th>{tr("Recommended action")}</th></tr></thead><tbody>{gaps.map(l=>{
      const target=ranked.find(r=>r.position===l.position&&r.affordable);
      const contract=projection.departures.some(d=>d.position===l.position&&d.reason==='contract');
      return <tr key={l.position}><td>{l.position}</td><td className={l.priority==='urgent'?'fd-warn':'fd-muted'}>{tr(NEED_LABEL[l.priority])}</td><td>{l.coverage}/{l.target}</td><td>{target?<button className="pg-link" onClick={()=>go('player',target.playerId)}>{pName(g.players[target.playerId])} · {target.score}/100</button>:'—'}</td><td>{tr(contract?'Review expiring contracts':target?'Review affordable target':'Scout this position')}</td></tr>;
    })}</tbody></table></div>:<p className="fd-ok">{tr("All projected squad slots are covered.")}</p>}
    {!g.staff?.recruitmentAnalyst&&<p className="hm-note">{tr("Hire a recruitment analyst for suggested transfer targets.")}</p>}
    <h3 className="pg-h" style={{marginTop:14}}>{tr("Projected departures")} · {projection.year}</h3>
    {projection.departures.length?<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("Position")}</th><th>{tr("Reason")}</th></tr></thead><tbody>{projection.departures.map(d=><tr key={d.playerId}><td><button className="pg-link" onClick={()=>go('player',d.playerId)}>{pName(g.players[d.playerId])}</button></td><td>{d.position}</td><td>{tr(DEPARTURE_LABEL[d.reason])}</td></tr>)}</tbody></table></div>:<p className="hm-note">{tr("No projected departures for this horizon.")}</p>}
    <p className="hm-note">{tr("Meeting recommendations are advisory and do not change contracts or submit offers.")}</p>
  </section>;
}

function DirectorDesk({g,go,update}:{g:GameState;go:(s:Screen,id?:string)=>void;update:(fn:(d:GameState)=>void)=>void}){
  const [selected,setSelected]=useState('');
  const [note,setNote]=useState('');
  const member=g.staff?.directorOfFootball;
  const state=directorOf(g),mandate=state?.mandate??DEFAULT_MANDATE;
  const candidates=member?directorCandidates(g):[];
  const target=candidates.some(p=>p.id===selected)?selected:candidates[0]?.id??'';
  const draft=state?.draft,player=draft?g.players[draft.playerId]:undefined;
  const blocked=draft?directorDraftBlock(g,draft):undefined;
  const limits=directorLimits(g,mandate);
  const money=(n:number)=>FD.formatMoney(toCur(n,g.currency),g.currency);
  const action=(fn:(d:GameState)=>string|null)=>{let err:string|null=null;update(d=>{err=fn(d);});setTimeout(()=>setNote(err??''),0);};
  const change=(m:Partial<DirectorMandate>)=>action(d=>setDirectorMandate(d,{...(directorOf(d)?.mandate??DEFAULT_MANDATE),...m}));
  const shares:DirectorShare[]=[25,50,100];
  if(!member)return <section className="pg-card"><div className="pg-row"><h2 className="pg-h">{tr("Director of football")}</h2><FD.Button size="sm" variant="secondary" onClick={()=>go('staff')}>{tr("Find staff")}</FD.Button></div><p className="hm-note">{tr("Appoint a director to prepare transfer offers for your approval.")}</p></section>;
  return <section className="pg-card" aria-labelledby="director-desk">
    <div className="pg-row" style={{justifyContent:'space-between'}}><div><h2 className="pg-h" id="director-desk">{tr("Director of football")} · {member.name}</h2><p className="hm-note">{tr("Offers are never submitted without your approval.")}</p></div><FD.Button size="sm" variant="ghost" onClick={()=>go('staff')}>{tr("Staff")}</FD.Button></div>
    <div className="recruit-metrics"><MetricCard label={tr("Director cash ceiling")} value={money(limits.cash)} tone="teal"/><MetricCard label={tr("Director weekly wage ceiling")} value={money(limits.wage)}/><MetricCard label={tr("Known recruitment targets")} value={candidates.length}/></div>
    <div style={{display:'flex',gap:16,flexWrap:'wrap',margin:'12px 0'}}>
      <div><div className="fd-label">{tr("Recruitment responsibility")}</div><div style={{display:'flex',gap:4}}>{(['manual','weekly'] as const).map(mode=><FD.Button key={mode} size="sm" variant={mandate.mode===mode?'primary':'secondary'} onClick={()=>change({mode})}>{tr(mode==='manual'?'On request':'Weekly proposals')}</FD.Button>)}</div></div>
      <div><div className="fd-label">{tr("Share of available transfer cash")}</div><div style={{display:'flex',gap:4}}>{shares.map(v=><FD.Button key={v} size="sm" variant={mandate.feeShare===v?'primary':'secondary'} onClick={()=>change({feeShare:v})}>{v}%</FD.Button>)}</div></div>
      <div><div className="fd-label">{tr("Share of remaining wage budget")}</div><div style={{display:'flex',gap:4}}>{shares.map(v=><FD.Button key={v} size="sm" variant={mandate.wageShare===v?'primary':'secondary'} onClick={()=>change({wageShare:v})}>{v}%</FD.Button>)}</div></div>
    </div>
    {note&&<p className="fd-warn" role="alert">{trMsg(note)}</p>}
    {draft?<div style={{border:'1px solid var(--border)',borderRadius:8,padding:12}}>
      <div className="pg-row"><strong>{tr("Awaiting manager approval")}</strong><span className="fd-muted">{formatDate(draft.date)}</span></div>
      <button className="pg-link" onClick={()=>go('player',draft.playerId)}>{player?pName(player):tr("Unavailable player")}</button><span className="fd-muted"> · {player?.pos} · {player?.age}</span>
      <div className="recruit-metrics" style={{margin:'10px 0'}}><MetricCard label={tr("Transfer fee")} value={money(draft.terms.fee)}/><MetricCard label={tr("Agent fees")} value={money(draft.terms.agentFee)}/><MetricCard label={tr("Weekly wage")} value={money(draft.terms.wage)}/><MetricCard label={tr("Contract length")} value={tr("{0} yr",{0:draft.terms.years})}/></div>
      <p className="hm-note">{tr("All fees paid upfront.")} · {tr(draft.terms.role)} · {tr(draft.terms.contractType)} · {tr("Total upfront cost")}: {money(draft.terms.fee+draft.terms.agentFee+draft.terms.signingBonus)}</p>
      {blocked&&<p className="fd-warn" role="status">{trMsg(blocked)}</p>}
      <div className="pg-row"><FD.Button disabled={!!blocked} onClick={()=>{if(window.confirm(tr("Submit this transfer offer with the displayed terms?")))action(submitDirectorDraft);}}>{tr("Approve and submit offer")}</FD.Button><FD.Button variant="secondary" onClick={()=>{update(discardDirectorDraft);setNote('');}}>{tr("Discard proposal")}</FD.Button></div>
    </div>:<div className="pg-row" style={{alignItems:'end',flexWrap:'wrap'}}>
      {candidates.length?<TacticalSelect label={tr("Recruitment target")} value={target} onChange={setSelected} options={candidates.map(p=>({value:p.id,label:pName(p)+' · '+p.pos+' · '+knowledgeOf(g,p)+'%'}))}/>:<p className="hm-note">{tr("Shortlist or scout players to at least 60% knowledge to request a proposal.")}</p>}
      <FD.Button disabled={!target||!windowOpen(g)} onClick={()=>action(d=>prepareDirectorDraft(d,target))}>{tr("Request proposal")}</FD.Button>
    </div>}
    {state?.lastResult&&<div className="pg-row" style={{marginTop:12}}><div><strong>{tr("Last submitted offer")}: {g.players[state.lastResult.playerId]?.name??tr("Unavailable player")}</strong><p className="hm-note">{trMsg(state.lastResult.outcome.message)}</p></div><FD.Button size="sm" variant="secondary" onClick={()=>go('offer',state.lastResult!.playerId)}>{tr("View offer")}</FD.Button></div>}
  </section>;
}

const POS = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];
const GRADE_TEXT = { A: 'A · top target', B: 'B · worth a look', C: 'C · depth' } as const;

/** Scout assignments and the players they recommend. */
const OBS_STATUS:Record<ObservationStatus,string>={active:'Watching',completed:'Report complete',recalled:'Recalled','staff-left':'Scout no longer employed',unavailable:'Player unavailable'};
function ObservationRow({job,g,go,recall}:{job:PlayerObservation;g:GameState;go:(s:Screen,id?:string)=>void;recall?:()=>void}){
  const p=g.players[job.playerId],summary=observationSummary(job);
  return <div className="pg-card" style={{marginTop:8}}>
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><div>{p?<button className="pg-link" onClick={()=>go('player',p.id)}>{pName(p)}</button>:<strong>{tr("Player unavailable")}</strong>}<div className="fd-muted">{job.scoutName} · {formatDate(job.started)}</div></div><span className={job.status==='completed'?'fd-ok':'fd-muted'}>{tr(OBS_STATUS[job.status])} · {summary.matches}/{job.target}</span>{recall&&<FD.Button size="sm" variant="secondary" onClick={recall}>{tr("Recall")}</FD.Button>}</div>
    <div className="recruit-knowledge" style={{margin:'8px 0'}}><span className="recruit-knowledge__track" aria-hidden="true"><span style={{width:(100*summary.matches/job.target)+'%'}}/></span><span>{summary.matches}/{job.target}</span></div>
    {summary.matches?<><div className="pg-row" style={{justifyContent:'flex-start',gap:12,flexWrap:'wrap'}}><span>{tr("Average rating")}: <strong>{summary.averageRating?.toFixed(2)}</strong></span><span>{tr("Minutes")}: {summary.minutes}</span><span>{tr("Goals")}: {summary.goals}</span><span>{tr("Assists")}: {summary.assists}</span></div>
      <details><summary>{tr("Match observation history")}</summary><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Date")}</th><th>{tr("Opponent")}</th><th>{tr("Minutes")}</th><th>{tr("Rating")}</th><th>{tr("Goals")}</th><th>{tr("Assists")}</th></tr></thead><tbody>{job.observations.map(o=><tr key={o.key}><td>{formatDate(o.date)}</td><td>{g.clubs[o.opponentId]?.name??o.opponentId}</td><td>{o.minutes}</td><td>{o.rating.toFixed(1)}</td><td>{o.goals}</td><td>{o.assists}</td></tr>)}</tbody></table></div></details></>:<p className="hm-note">{tr("No competitive appearances recorded yet.")}</p>}
  </div>;
}
function ObservationDeskPanel({g,go,update}:{g:GameState;go:(s:Screen,id?:string)=>void;update:(fn:(d:GameState)=>void)=>void}){
  const desk=observationDesk(g);
  const [player,setPlayer]=useState(''),[scout,setScout]=useState(''),[count,setCount]=useState<ObservationCount>(3),[msg,setMsg]=useState(''),[expanded,setExpanded]=useState(false);
  const targets=observationTargets(g).filter(p=>!desk.active.some(a=>a.playerId===p.id)),scouts=availableObservationScouts(g);
  const selected=targets.some(p=>p.id===player)?player:targets[0]?.id??'',assigned=scouts.some(m=>m.id===scout)?scout:scouts[0]?.id??'';
  const send=()=>{const error=startObservation(structuredClone(g),selected,assigned,count);if(error){setMsg(error);return;}update(d=>{startObservation(d,selected,assigned,count);});setMsg('Observation assignment started.');};
  return <section className="pg-card" aria-labelledby="observation-desk-heading">
    <h2 className="pg-h" id="observation-desk-heading">{tr("Individual match scouting")}</h2>
    <p className="hm-note">{tr("Assign a scout to watch actual competitive appearances. Missed matches and friendlies do not count. Observations supplement the standard player knowledge reports.")}</p>
    <div className="net-form">
      <TacticalSelect label={tr("Player")} value={selected} onChange={setPlayer} options={targets.length?targets.map(p=>({value:p.id,label:pName(p)+' · '+p.pos,detail:clubName(g,p.clubId)})):[{value:'',label:tr("No eligible observation targets")}]}/>
      <TacticalSelect label={tr("Assigned scout")} value={assigned} onChange={setScout} options={scouts.length?scouts.map(m=>({value:m.id,label:m.name,detail:tr("Observation skill")+' '+scoutSkill(m,'observation')+'/20'})):[{value:'',label:tr("No available scout")}]}/>
      <TacticalSelect label={tr("Matches to observe")} value={String(count)} onChange={v=>setCount(Number(v) as ObservationCount)} options={[1,3,5].map(n=>({value:String(n),label:String(n)}))}/>
      <FD.Button size="sm" disabled={!selected||!assigned||desk.active.length>=5} onClick={send}>{tr("Start observation")}</FD.Button>
    </div>
    {msg&&<p className="hm-note" role="status">{tr(msg)}</p>}
    <h3 className="pg-h">{tr("Active observations")} · {desk.active.length}/5</h3>
    {desk.active.length?desk.active.map(job=><ObservationRow key={job.id} job={job} g={g} go={go} recall={()=>update(d=>{recallObservation(d,job.id);})}/>):<p className="hm-note">{tr("No active observations. Shortlist a player to begin.")}</p>}
    <h3 className="pg-h" style={{marginTop:14}}>{tr("Observation reports")}</h3>
    {desk.archive.length?desk.archive.slice(0,expanded?40:5).map(job=><ObservationRow key={job.id} job={job} g={g} go={go}/>):<p className="hm-note">{tr("Completed and recalled observations appear here.")}</p>}
    {desk.archive.length>5&&<FD.Button variant="ghost" size="sm" onClick={()=>setExpanded(v=>!v)}>{tr(expanded?'Show less':'Show all reports')}</FD.Button>}
  </section>;
}

function ScoutingCoveragePanel({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const plan=coverageOf(g);
  const [scope,setScope]=useState<CoverageScope>(plan?.scope??'domestic');
  const [limit,setLimit]=useState(plan?.limit??250000);
  const [message,setMessage]=useState('');
  const money=(n:number)=>FD.formatMoney(toCur(n,g.currency),g.currency);
  const countries=coveredCountries(g,plan?.scope??scope);
  const all=g.world.countries.slice().sort((a,b)=>countryFamiliarity(g,b.id)-countryFamiliarity(g,a.id)||a.name.localeCompare(b.name));
  const limits=[...new Set([50000,250000,1000000,5000000,plan?.limit??250000])].sort((a,b)=>a-b);
  const save=()=>{
    const error=configureCoverage(structuredClone(g),scope,limit);
    if(error){setMessage(error);return;}
    update(d=>{configureCoverage(d,scope,limit);});setMessage('Scouting coverage updated.');
  };
  return <section className="pg-card" aria-labelledby="scouting-coverage-heading">
    <h2 className="pg-h" id="scouting-coverage-heading">{tr("Scouting coverage and budget")}</h2>
    <p className="hm-note">{tr("Choose an optional coverage package and seasonal assignment budget. Travel costs are paid upfront when a scout is sent; recalling a scout does not refund them.")}</p>
    {!plan?<p className="hm-note">{tr("Unrestricted legacy scouting is active until you configure a package.")}</p>:<div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><strong>{tr(coverageLabel(plan.scope))} · {plan.year}</strong><span>{tr("Scouting budget")}: {money(plan.limit)}</span><span>{tr("Spent")}: {money(plan.spent)}</span><span>{tr("Remaining")}: {money(Math.max(0,plan.limit-plan.spent))}</span></div>}
    <div className="net-form">
      <TacticalSelect label={tr("Coverage package")} value={scope} onChange={v=>setScope(v as CoverageScope)} options={(['domestic','regional','worldwide'] as const).map(v=>({value:v,label:tr(coverageLabel(v)),detail:coveredCountries(g,v).length+' '+tr("Countries")}))}/>
      <TacticalSelect label={tr("Seasonal scouting budget")} value={String(limit)} onChange={v=>setLimit(Number(v))} options={limits.map(v=>({value:String(v),label:money(v)}))}/>
      <FD.Button size="sm" onClick={save}>{tr("Apply coverage")}</FD.Button>
    </div>
    {message&&<p className="hm-note" role="status">{tr(message)}</p>}
    <p className="hm-note">{tr("Coverage applies to new network assignments only. Existing assignments, direct player scouting and previously acquired knowledge are preserved.")}</p>
    <details><summary>{tr("Country familiarity")} · {countries.length} {tr("Countries")}</summary>
      <p className="hm-note">{tr("Weekly funded scouting builds familiarity in visited countries and improves initial player knowledge from future reports.")}</p>
      <div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Country")}</th><th>{tr("Country familiarity")}</th><th>{tr("Coverage")}</th></tr></thead><tbody>{all.map(c=><tr key={c.id}><td>{c.name}</td><td>{countryFamiliarity(g,c.id)}%</td><td className={countries.includes(c.id)?'fd-ok':'fd-muted'}>{tr(countries.includes(c.id)?'Covered':'Outside coverage')}</td></tr>)}</tbody></table></div>
    </details>
  </section>;
}

function Network({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const n = g.network ?? { assignments: [], recs: [], seq: 0 };
  const [kind, setKind] = useState<Assignment['kind']>('brief');
  const [target, setTarget] = useState('');
  const [pos, setPos] = useState('');
  const [minAge,setMinAge]=useState(15);
  const [maxAge, setMaxAge] = useState(23);
  const [objective,setObjective]=useState<RecruitmentObjective>('any');
  const [scoutId,setScoutId]=useState('');
  const [maxPrice, setMaxPrice] = useState(() => toCur(g.clubs[g.userClubId].transferBudget, g.currency));
  const [weeks, setWeeks] = useState(8);
  const [msg, setMsg] = useState('');
  const cname = (c: string) => g.world.countries.find((x) => x.id === c)?.name ?? nationName(c);
  const managed=coverageOf(g),allowed=managed?coveredCountries(g,managed.scope):undefined;
  const countries = [...new Set(Object.values(g.clubs).filter(c=>c.league&&(!allowed||allowed.includes(c.country))).map(c=>c.country))].sort((a,b)=>cname(a).localeCompare(cname(b)));
  const leagues = g.world.leagues.filter(l=>!allowed||allowed.includes(l.country)).sort((a,b)=>a.country.localeCompare(b.country)||a.tier-b.tier);
  const selectedTarget=kind==='country'?(countries.includes(target)?target:countries[0]):kind==='league'?(leagues.some(l=>l.id===target)?target:leagues[0]?.id):undefined;
  const quote=quoteCoverage(g,{kind,target:selectedTarget},weeks);
  const max = maxAssignments(g);
  const send = () => {
    const a={kind,scoutId:scoutId||undefined,target:selectedTarget,brief:{...(pos?{pos}:{}),minAge,maxAge,maxPrice:fromCur(maxPrice,g.currency),objective}};
    const err = addAssignment(structuredClone(g), a, weeks);
    if (err) { setMsg(err); return; }
    setMsg('');setScoutId('');
    update((d) => { addAssignment(d, a, weeks); assignments(d); });
  };
  const recs = n.recs.filter((r) => g.players[r.playerId] && g.players[r.playerId].clubId !== g.userClubId);
  return (
    <section className="pg-card" aria-labelledby="net-h">
      <div className="talk__head"><h2 className="pg-h" id="net-h" style={{ margin: 0 }}>{tr("Scouting network")}</h2><span className="fd-muted talk__meta">{n.assignments.length}/{max} · {tr("Active assignments")}</span></div>
      {n.assignments.length ? (
        <ul className="net-list">{n.assignments.map((a) => (
          <li key={a.id}><strong>{assignmentLabel(g, a, cname)}</strong><span className="fd-muted">{scoutFor(g,a.scoutId)?.name??tr("Chief scout")} · {formatDate(a.until)} · {a.found} {tr("Recommendations")}{a.coverage?' · '+FD.formatMoney(toCur(a.coverage.cost,g.currency),g.currency):''}</span><FD.Button size="sm" variant="ghost" onClick={() => update((d) => endAssignment(d, a.id))}>{tr("Recall")}</FD.Button></li>
        ))}</ul>
      ) : <p className="hm-note" style={{ marginTop: 0 }}>{tr("No scouts on assignment. Send one below: each reports weekly with the players who stood out.")}</p>}
      {n.assignments.length < max ? (
        <div className="net-form">
          <TacticalSelect label={tr("Assignment type")} value={kind} onChange={v=>{setKind(v as Assignment['kind']);setTarget('');}} options={[{value:'brief',label:tr(managed?'Coverage area':'Worldwide')},{value:'country',label:tr("A country")},{value:'league',label:tr("A league")}]}/>
          {kind==='country'&&<TacticalSelect label={tr("Country")} value={selectedTarget||''} onChange={setTarget} options={countries.map(c=>({value:c,label:cname(c)}))}/>}
          {kind==='league'&&<TacticalSelect label={tr("League")} value={selectedTarget||''} onChange={setTarget} options={leagues.map(l=>({value:l.id,label:l.name+' ('+cname(l.country)+')'}))}/>}
          <TacticalSelect label={tr("Recruitment objective")} value={objective} onChange={v=>setObjective(v as RecruitmentObjective)} options={(['any','starter','prospect','depth'] as const).map(v=>({value:v,label:tr(objectiveLabel(v))}))}/>
          <TacticalSelect label={tr("Assigned scout")} value={scoutId} onChange={setScoutId} options={[{value:'',label:g.staff?.scout?.name??tr("Chief scout"),detail:n.assignments.filter(a=>!a.scoutId).length+'/'+chiefAssignmentCapacity(g)},...(g.recruitmentScouts??[]).filter(m=>!n.assignments.some(a=>a.scoutId===m.id)&&!g.playerObservations?.active.some(a=>a.scoutId===m.id)).map(m=>({value:m.id,label:m.name,detail:tr("Judging current ability")+' '+scoutSkill(m,'current')+' · '+tr("Judging potential")+' '+scoutSkill(m,'potential')}))]}/>
          <TacticalSelect label={tr("Position")} value={pos} onChange={setPos} options={[{value:'',label:tr("Any")},...POS.map(p=>({value:p,label:p}))]}/>
          <FD.Field label={tr("Minimum age")}><FD.NumberInput value={minAge} min={15} max={40} onChange={setMinAge} label={tr("Minimum age")}/></FD.Field>
          <FD.Field label={tr("Max age")}><FD.NumberInput value={maxAge} min={15} max={40} onChange={setMaxAge} label={tr("Maximum age")}/></FD.Field>
          <FD.Field label={tr("Max asking price")}><FD.MoneyInput value={maxPrice} onChange={setMaxPrice} currency={g.currency} label={tr("Maximum asking price")}/></FD.Field>
          <TacticalSelect label={tr("Weeks")} value={String(weeks)} onChange={v=>setWeeks(Number(v))} options={[4,8,12].map(w=>({value:String(w),label:w+' '+tr("Weeks")}))}/>
          {managed&&<p className={typeof quote==='string'?'fd-warn':'hm-note'}>{typeof quote==='string'?tr(quote):quote?tr("Estimated assignment cost")+': '+FD.formatMoney(toCur(quote.cost,g.currency),g.currency):''}</p>}
          <FD.Button icon="scouting" disabled={typeof quote==='string'} onClick={send}>{tr("Send a scout")}</FD.Button>
        </div>
      ) : null}
      {msg ? <p className="fd-warn" role="status">{tr(msg)}</p> : null}
      <h3 className="pg-h" style={{ marginTop: 14 }}>{tr("Recommendations")}</h3>
      {recs.length ? (
        <div className="fd-table-wrap"><table className="fd-table">
          <thead><tr>{['Player', 'Club', 'Pos', 'Age', 'Scout says', '', ''].map((c, i) => <th key={i} scope="col" className={i === 3 ? 'fd-num' : undefined}><span className="fd-th">{c}</span></th>)}</tr></thead>
          <tbody>{recs.map((r) => {
            const p = g.players[r.playerId];
            return (
              <tr key={r.playerId} className="fx-click" onClick={() => go('player', p.id)}>
                <td><strong>{pName(p)}</strong></td><td className="fd-muted">{g.clubs[p.clubId]?.name ?? tr("Free agent")}</td><td><span className="fd-pos">{p.pos}</span></td><td className="fd-num">{p.age}</td>
                <td><span className={`net-grade net-grade--${r.grade}`}>{GRADE_TEXT[r.grade]}</span> <span className="fd-muted">{tr(r.why)}</span>{r.scoutName&&<div className="fd-muted">{r.scoutName} · {tr("Known")} {knowledgeOf(g,p)}%{scoutingFreshness(g,p).freshness==='stale'?' · '+tr("Stale report"):''}</div>}</td>
                <td className="fd-muted">{formatDate(r.date)}</td>
                <td onClick={(e) => e.stopPropagation()}><span className="pg-row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                  <FD.Button size="sm" variant="ghost" onClick={() => update((d) => { if (!d.shortlist.includes(p.id)) d.shortlist.push(p.id); dismiss(d, p.id); })}>{tr("Shortlist")}</FD.Button>
                  <FD.Button size="sm" variant="ghost" onClick={()=>{const err=startScouting(structuredClone(g),p.id);if(err){setMsg(err);return;}setMsg('');update(d=>{startScouting(d,p.id);});}}>{tr("Scout fully")}</FD.Button>
                  <FD.Button size="sm" variant="ghost" onClick={() => update((d) => dismiss(d, p.id))} aria-label={`Dismiss ${pName(p)}`}>×</FD.Button>
                </span></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      ) : <p className="hm-note" style={{ margin: 0 }}>{tr("No recommendations yet. Scouts report once a week.")}</p>}
    </section>
  );
}
