import {useState} from 'react';
import MetricCard from '../components/ui/MetricCard';
import TacticalSelect from './TacticalSelect';
import {medicalPlansOf,medicalPlanFor,startMedicalPlan,cancelMedicalPlan,type MedicalPlanKind} from '../engine/medical-plans';
import {rehabilitationQuality} from '../engine/rehabilitation-quality';
import { FD } from '../ds';
import { formatDate } from '../engine/fixtures';
import { canRush, injuryDuration, medicalReport, RELAPSE_CHANCE, returnDate, riskWord, rushBack } from '../engine/medical';
import { staffRating,scienceInjuryFactor } from '../engine/staff';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { tr } from '../i18n';

/** The medical centre: who is out and until when, injury risk across the squad with the physio's advice, and
    the season's injuries. */
export default function Medical({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const r = medicalReport(g);
  const physio = g.staff?.physio, fitness = g.staff?.fitness;
  const high = r.fit.filter((x) => x.risk >= 60).length;
  const desk=medicalPlansOf(g),active=desk?.active??[],science=g.staff?.sportsScientist,quality=rehabilitationQuality(g,g.userClubId);
  const [playerId,setPlayerId]=useState(''),[note,setNote]=useState('');
  const candidates=[...r.injured,...r.fit.map(x=>x.p)].filter(p=>!medicalPlanFor(g,p));
  const selected=candidates.find(p=>p.id===playerId)??candidates[0];
  const planLabel=(kind:MedicalPlanKind)=>tr(kind==='return'?'Gradual return to training':'Preventive rest');
  const planStatus=(id:string)=>{const p=g.players[id],a=p?medicalPlanFor(g,p):undefined;return a?(a.kind==='rest'?tr('Reduced training load'):(p?.injuredFor??0)>0?tr('Awaiting injury clearance'):tr('Gradual return to training')):undefined;};
  const begin=()=>{if(!selected)return;let err:string|null=null;update(d=>{err=startMedicalPlan(d,selected.id,selected.injuredFor>0?'return':'rest');});setTimeout(()=>setNote(err??'Medical workload plan started'),0);};
  const name = (id: string, n: string) => <button type="button" className="pg-link club-name" onClick={() => go('player', id)}><strong>{n}</strong></button>;
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Medical centre")}</h1><p className="pg-sub">{r.injured.length}{tr(" injured · ")}{high}{tr(" at high risk · head physio ")}{physio ? `${physio.name} (${staffRating(g, 'physio')}/20)` : 'none: hire one on the Staff screen'}{fitness ? tr(" · fitness coach {0} ({1}/20)", { 0: fitness.name, 1: staffRating(g, 'fitness') }) : ''}</p></div>
      </div>
      <div className="recruit-metrics"><MetricCard label={tr("Injured")} value={r.injured.length}/><MetricCard label={tr("High risk")} value={high} tone={high?'warning':'default'}/><MetricCard label={tr("Active medical plans")} value={active.length}/><MetricCard label={tr("Rehabilitation quality")} value={quality.physio+'/20'}/></div>
      <section className="pg-card" aria-labelledby="medical-department-heading">
        <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><h2 className="pg-h" id="medical-department-heading">{tr("Medical department")}</h2><FD.Button variant="secondary" size="sm" onClick={()=>go('staff')}>{tr("Staff")}</FD.Button></div>
        <div className="recruit-metrics"><MetricCard label={tr("Physio")} value={physio?physio.name+' · '+physio.rating+'/20':tr("Vacant")}/><MetricCard label={tr("Fitness coach")} value={fitness?fitness.name+' · '+fitness.rating+'/20':tr("Vacant")}/><MetricCard label={tr("Sports scientist")} value={science?science.name+' · '+science.rating+'/20':tr("Vacant")}/><MetricCard label={tr("Training injury risk")} value={Math.round((scienceInjuryFactor(g)-1)*100)+'%'}/></div>
        <p className="hm-note">{tr("Risk ratings are relative simulation indicators, not injury probabilities. Fatigue and sports science contribute to the assessment.")}</p>
      </section>
      <section className="pg-card" aria-labelledby="medical-plans-heading">
        <h2 className="pg-h" id="medical-plans-heading">{tr("Medical workload plans")}</h2>
        <p className="hm-note">{tr("Preventive rest reduces training load by 50% for seven days. A gradual return uses reduced load during injury and for seven days after clearance. Plans reduce training exposure and development but do not change injury dates or prevent match selection.")}</p>
        <div className="net-form"><TacticalSelect label={tr("Player")} value={selected?.id??''} onChange={setPlayerId} options={candidates.length?candidates.map(p=>({value:p.id,label:p.name+' · '+p.pos,detail:planLabel(p.injuredFor>0?'return':'rest')})):[{value:'',label:tr("No eligible players")}]}/><FD.Button disabled={!selected||active.length>=12} onClick={begin}>{selected?planLabel(selected.injuredFor>0?'return':'rest'):tr("Start medical plan")}</FD.Button></div>
        {note&&<p className="hm-note" role="status">{tr(note)}</p>}
        {active.length?<div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("Plan")}</th><th>{tr("Status")}</th><th>{tr("Completes")}</th><th>{tr("Action")}</th></tr></thead><tbody>{active.map(a=><tr key={a.playerId}><td>{name(a.playerId,a.name)}</td><td>{planLabel(a.kind)}</td><td>{planStatus(a.playerId)??'—'}</td><td>{a.until?formatDate(a.until):'—'}</td><td><FD.Button size="sm" variant="secondary" onClick={()=>update(d=>cancelMedicalPlan(d,a.playerId))}>{tr("Cancel plan")}</FD.Button></td></tr>)}</tbody></table></div>:<p className="hm-note">{tr("No active medical workload plans.")}</p>}
        {!!desk?.history.length&&<><h3 className="pg-h" style={{marginTop:12}}>{tr("Medical plan history")}</h3><div className="fd-table-wrap"><table className="fd-mini"><thead><tr><th>{tr("Date")}</th><th>{tr("Player")}</th><th>{tr("Plan")}</th><th>{tr("Status")}</th></tr></thead><tbody>{desk.history.slice(0,6).map((h,i)=><tr key={i}><td>{formatDate(h.date)}</td><td>{h.name}</td><td>{planLabel(h.kind)}</td><td>{tr(h.status==='completed'?'Plan completed':h.status==='cancelled'?'Plan cancelled':'Player left')}</td></tr>)}</tbody></table></div></>}
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Injured")}</h2>
        {r.injured.length ? (
          <div className="fd-table-wrap"><table className="fd-table">
            <thead><tr><th scope="col"><span className="fd-th">{tr("Player")}</span></th><th scope="col"><span className="fd-th">{tr("Injury")}</span></th><th scope="col" className="fd-num"><span className="fd-th">{tr("Out")}</span></th><th scope="col"><span className="fd-th">{tr("Back around")}</span></th><th scope="col"><span className="fd-th">{tr("Rush back")}</span></th></tr></thead>
            <tbody>{r.injured.map((p) => {
              const back = returnDate(g, p);
              const duration = injuryDuration(g, p);
              return (
                <tr key={p.id}>
                  <td>{name(p.id, p.name)} <span className="fd-pos">{p.pos}</span></td>
                  <td>{p.injury?.type ? tr(p.injury.type) : tr("Injury")}{planStatus(p.id)&&<div className="fd-muted">{planStatus(p.id)}</div>}{p.injury?.rushed ? <span className="fd-tag fd-tag--warn" style={{ marginLeft: 6 }}>{tr("Rushed")}</span> : null}</td>
                  <td className="fd-num">{duration.amount} {tr(duration.amount === 1 ? duration.unit : duration.unit + 's')}</td>
                  <td>{back ? formatDate(back) : '—'}</td>
                  <td>{canRush(p) ? <FD.Button size="sm" variant="secondary" onClick={() => { if (window.confirm(tr("Rush {0} back? He'll be out {1} instead of {2}, but has about a {3}% chance in each of his first two games of breaking down again, for longer.", { 0: p.name, 1: Math.ceil(duration.amount / 2) + ' ' + tr(duration.unit + 's'), 2: duration.amount + ' ' + tr(duration.unit + 's'), 3: Math.round(RELAPSE_CHANCE * 100) }))) update((d) => rushBack(d, p.id)); }}>{tr("Rush back")}</FD.Button> : <span className="fd-muted">{p.injury?.rushed ? tr("Already rushed") : tr("Back soon")}</span>}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <p className="hm-note">{tr("Nobody is injured.")}</p>}
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Injury risk")}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>{tr("From how injury-prone he is, how tired, his age and natural fitness, your fitness coach and training facilities. Rested, fresh players get hurt less.")}</p>
        <div className="fd-table-wrap"><table className="fd-table">
          <thead><tr><th scope="col"><span className="fd-th">{tr("Player")}</span></th><th scope="col"><span className="fd-th">{tr("Risk")}</span></th><th scope="col" className="fd-num"><span className="fd-th">{tr("Fitness")}</span></th><th scope="col"><span className="fd-th">{tr("Physio's advice")}</span></th></tr></thead>
          <tbody>{r.fit.map(({ p, risk, advice }) => (
            <tr key={p.id}>
              <td>{name(p.id, p.name)} <span className="fd-pos">{p.pos}</span></td>
              <td><span className="sub-cond"><span className="fd-meter"><span className={`fd-meter__bar fd-meter__bar--${risk >= 60 ? 'high' : risk >= 38 ? 'medium' : 'low'}`} style={{ width: risk + '%' }} /></span><span className={risk >= 60 ? 'fd-money--neg' : risk >= 38 ? 'fd-warn' : 'fd-muted'}>{tr(riskWord(risk))}</span></span></td>
              <td className="fd-num">{Math.round(p.condition ?? 100)}%<div className="fd-muted">{tr("Training fatigue")}: {Math.round(p.trainingFatigue??0)}%</div></td>
              <td className={advice ? '' : 'fd-muted'}>{advice ? tr(advice) : tr("Fine to play")}{planStatus(p.id)&&<div className="fd-muted">{planStatus(p.id)}</div>}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("This season's injuries")}</h2>
        {r.log.length ? (
          <ul className="med-log">{r.log.map((l, i) => <li key={i}><span className="fd-muted">{formatDate(l.date)}</span> {name(l.playerId, l.name)} · {l.type}{tr(" · out ")}{l.calendarDays ?? l.out} {tr(l.calendarDays !== undefined ? (l.calendarDays === 1 ? 'day' : 'days') : (l.out === 1 ? 'match' : 'matches'))} <span className="fd-muted">({l.cause === 'training' ? tr("in training") : l.cause === 'relapse' ? 'relapse' : tr("in a match")})</span></li>)}</ul>
        ) : <p className="hm-note">{tr("No injuries yet this season.")}</p>}
      </section>
    </div>
  );
}
