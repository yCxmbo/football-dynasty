import {useState} from 'react';
import type {GameState} from '../engine/types';
import {setPieceReport,conversionRate,SET_PIECE_KINDS,type Totals} from '../engine/set-piece-analytics';
import {tr} from '../i18n';
import {pName} from '../engine/namesakes';
const fmt=(n:number)=>n.toFixed(2);
const rate=(t:Totals)=>{const v=conversionRate(t);return v===null?'—':v.toFixed(1)+'%';};
const label=(key:string)=>key.split(':').map(k=>({corner:'Corners',fk:'Free kicks',throwIn:'Throw-ins',cornerDefence:'Defending corners',fkDefence:'Defending free kicks',throwDefence:'Defending throw-ins'}[k]??k.replace(/-/g,' '))).join(' · ');
export default function SetPieceAnalytics({g}:{g:GameState}) {
  const [open,setOpen]=useState(false),[limit,setLimit]=useState(0);
  const report=open?setPieceReport(g.fixtures,g.userClubId,limit):undefined;
  return <div className="sp-routines">
    <div className="pg-row"><h3 className="pg-h">Set-piece performance</h3><button className="pg-link" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide analytics':'View analytics'}</button></div>
    {report?<>
      <label className="sp-field"><span className="fd-label">Match window</span><select className="fd-input" value={limit} onChange={e=>setLimit(Number(e.target.value))}><option value={0}>Current season</option><option value={5}>Last 5 competitive matches</option><option value={10}>Last 10 competitive matches</option><option value={20}>Last 20 competitive matches</option></select></label>
      <p className="hm-note">{report.tracked} of {report.played} competitive matches have detailed set-piece tracking. Older records are excluded, not counted as zero.</p>
      {report.tracked===0?<p role="status">No tracked matches in this period. Play a competitive match to start collecting data.</p>:<>
        <div className="training-readiness__grid">
          <div><span className="fd-label">Goals scored</span><strong>{report.totals.for.goals}</strong><span className="hm-note">{fmt(report.totals.for.xg)} xG</span></div>
          <div><span className="fd-label">Goals conceded</span><strong>{report.totals.against.goals}</strong><span className="hm-note">{fmt(report.totals.against.xg)} xGA</span></div>
          <div><span className="fd-label">Conversion</span><strong>{rate(report.totals.for)}</strong><span className="hm-note">{report.totals.for.attempts} restarts</span></div>
          <div><span className="fd-label">Opposition conversion</span><strong>{rate(report.totals.against)}</strong><span className="hm-note">{report.totals.against.attempts} restarts</span></div>
        </div>
        <p className="hm-note">Conversion is goals per recorded restart, not goals per shot. Throw-ins cover simulated attacking restarts only. Shootouts and counterattack goals are excluded.</p>
        <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Restart</th><th>For</th><th>Goals</th><th>xG</th><th>Against</th><th>Conceded</th><th>xGA</th></tr></thead><tbody>{SET_PIECE_KINDS.map(k=>{const v=report.kinds[k];return <tr key={k}><td>{k}</td><td>{v.for.attempts}</td><td>{v.for.goals}</td><td>{fmt(v.for.xg)}</td><td>{v.against.attempts}</td><td>{v.against.goals}</td><td>{fmt(v.against.xg)}</td></tr>;})}</tbody></table></div>
        {([{label:tr("Corner flank performance"),stats:report.cornerFlanks},{label:tr("Free-kick flank performance"),stats:report.freeKickFlanks},{label:tr("Throw-in flank performance"),stats:report.throwInFlanks}]).map(({label,stats})=>
          stats.left.for.attempts+stats.left.against.attempts+stats.right.for.attempts+stats.right.against.attempts>0?<div key={label}><h4>{label}</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>{tr("Restart flank")}</th><th>For</th><th>Goals</th><th>xG</th><th>Against</th><th>Conceded</th><th>xGA</th></tr></thead><tbody>{(['left','right','unknown'] as const).map(k=>{const v=stats[k];return <tr key={k}><td>{k==='left'?tr("Left flank"):k==='right'?tr("Right flank"):tr("Unspecified flank")}</td><td>{v.for.attempts}</td><td>{v.for.goals}</td><td>{fmt(v.for.xg)}</td><td>{v.against.attempts}</td><td>{v.against.goals}</td><td>{fmt(v.against.xg)}</td></tr>;})}</tbody></table></div></div>:null)}

        {(['attack','defence'] as const).map(phase=><div key={phase}><h4>{phase==='attack'?'Attacking routine effectiveness':'Defensive routine effectiveness'}</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Routine</th><th>Restarts</th><th>{phase==='attack'?'Goals':'Conceded'}</th><th>{phase==='attack'?'xG':'xGA'}</th><th>Conversion</th></tr></thead><tbody>{Object.entries(report.routines[phase]).sort((a,b)=>b[1].attempts-a[1].attempts||a[0].localeCompare(b[0])).map(([k,v])=><tr key={k}><td>{label(k)}</td><td>{v.attempts}</td><td>{v.goals}</td><td>{fmt(v.xg)}</td><td>{rate(v)}</td></tr>)}</tbody></table></div></div>)}
        <h4>Player contributions</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Player</th><th>Restarts taken</th><th>Selected receiver</th><th>Goals</th><th>Assists</th></tr></thead><tbody>{Object.entries(report.players).sort((a,b)=>b[1].goals+b[1].assists-a[1].goals-a[1].assists||b[1].deliveries-a[1].deliveries).map(([id,v])=><tr key={id}><td>{g.players[id]?pName(g.players[id]):id}</td><td>{v.deliveries}</td><td>{v.receipts}</td><td>{v.goals}</td><td>{v.assists}</td></tr>)}</tbody></table></div>
        <h4>Match history</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Date</th><th>Goals</th><th>Conceded</th><th>xG</th><th>xGA</th></tr></thead><tbody>{report.trend.slice().reverse().map(v=><tr key={v.id}><td>{v.date}</td><td>{v.for.goals}</td><td>{v.against.goals}</td><td>{fmt(v.for.xg)}</td><td>{fmt(v.against.xg)}</td></tr>)}</tbody></table></div>
      </>}
    </>:null}
  </div>;
}
