import {useState} from 'react';
import {tacticalPerformance,per90} from '../engine/tactical-performance';
import type {Fixture} from '../engine/types';
import {formationLabel} from '../engine/match';
import {INSTRUCTION_OPTIONS} from '../engine/instructions';
import {AUTOMATION_ACTIONS} from '../engine/tactical-automation';
import {tr} from '../i18n';
import TacticalSelect,{FormationThumbnail} from './TacticalSelect';

const rate=(total:number,minutes:number)=>per90(total,minutes)?.toFixed(2)??'—';
export default function TacticalPerformance({fixtures,clubId}:{fixtures:Fixture[];clubId:string}){
  const [limit,setLimit]=useState('10');
  const report=tacticalPerformance(fixtures,clubId,Number(limit));
  const header=(label:string)=><thead><tr>{[label,'Matches','Minutes','Goals for / against','xG for / against per 90'].map((s,i)=><th key={s} scope="col" className={i?'fd-num':undefined}>{tr(s)}</th>)}</tr></thead>;
  const cells=(r:{matches:number;minutes:number;goalsFor:number;goalsAgainst:number;xgFor:number;xgAgainst:number})=><><td className="fd-num">{r.matches}</td><td className="fd-num">{r.minutes}</td><td className="fd-num">{r.goalsFor} – {r.goalsAgainst}</td><td className="fd-num">{rate(r.xgFor,r.minutes)} – {rate(r.xgAgainst,r.minutes)}</td></>;
  return <section className="pg-card">
    <div className="pg-row" style={{flexWrap:'wrap',gap:12}}>
      <h2 className="pg-h">{tr("Tactical performance")}</h2>
      <div style={{minWidth:220}}><TacticalSelect label={tr("Match window")} value={limit} onChange={setLimit} options={[{value:'5',label:tr("Last 5 competitive matches")},{value:'10',label:tr("Last 10 competitive matches")},{value:'20',label:tr("Last 20 competitive matches")},{value:'0',label:tr("Current season")}]}/></div>
    </div>
    <div className="hm-strip">
      <div className="hm-stat"><span className="fd-label">{tr("Matches with formation tracking")}</span><strong>{report.trackedMatches}/{report.played}</strong></div>
      <div className="hm-stat"><span className="fd-label">{tr("Tracked minutes")}</span><strong>{report.trackedMinutes}</strong></div>
      <div className="hm-stat"><span className="fd-label">{tr("Matches with recorded responses")}</span><strong>{report.ruleMatches}</strong></div>
    </div>
    <h3 className="pg-h">{tr("Formation usage")}</h3>
    {report.shapes.length?<div className="fd-table-wrap"><table className="fd-table">{header('Formation')}<tbody>{report.shapes.map(r=><tr key={r.key}><td><div style={{display:'flex',alignItems:'center',gap:10}}><FormationThumbnail formation={r.shape.base}/><div><strong>{formationLabel(r.shape.base)}</strong><div className="fd-muted">{tr("With the ball")}: {formationLabel(r.shape.attack)} · {tr("Without the ball")}: {formationLabel(r.shape.defence)}</div></div></div></td>{cells(r)}</tr>)}</tbody></table></div>:<p className="hm-note">{tr("Play a new detailed match to start tracking formation minutes. Older final shapes are not used as minute-by-minute evidence.")}</p>}
    <h3 className="pg-h">{tr("Automatic responses")}</h3>
    {report.responses.length?<div className="fd-table-wrap"><table className="fd-table">{header('Rule response')}<tbody>{report.responses.map(r=><tr key={r.key}><td><strong>{tr(AUTOMATION_ACTIONS.find(a=>a.value===r.response.action)?.label??r.response.action)}</strong>
      {Object.entries(r.response.change).length>0&&<div className="fd-muted">{Object.entries(r.response.change).map(([k,v])=>{const option=INSTRUCTION_OPTIONS.find(o=>o.key===k);return tr(option?.label??k)+': '+tr(option?.options.find(o=>o.value===v)?.label??String(v));}).join(' · ')}</div>}
      {(['base','attack','defence'] as const).map(phase=>{const p=r.response.phases?.[phase];return p?<div key={phase} className="fd-muted">{tr(phase==='base'?'Base formation':phase==='attack'?'With the ball':'Without the ball')}: {formationLabel(p.formation)}{p.roles?.length? ' · '+p.roles.map(role=>'#'+(role.slot+1)+' '+role.role.toUpperCase()+'-'+role.duty).join(', '):''}</div>:null;})}
      </td>{cells(r)}</tr>)}</tbody></table></div>:<p className="hm-note">{tr("No recorded automatic responses in this window.")}</p>}
    <p className="hm-note">{tr("Rates use recorded minutes only. Opponents, score state and small samples affect outcomes; these are observations, not proof of tactical superiority. Untracked matches are excluded.")}</p>
  </section>;
}
