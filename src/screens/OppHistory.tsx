import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';
import OppScoreStates from './OppScoreStates';
import {summarizeScoreStates} from '../engine/opposition-score-state';
import {useState} from 'react';
import {historicalMatches,summarizeHistory,historicalTendencies} from '../engine/opposition-history';
import type {Fixture,GameState} from '../engine/types';
export default function OppHistory({g,f,oppId,defaultOpen=false}:{defaultOpen?:boolean;g:GameState;f:Fixture;oppId:string}){
  const [open,setOpen]=useState(defaultOpen),[venue,setVenue]=useState('all'),[limit,setLimit]=useState(10);
  const all=open?historicalMatches(g.fixtures,oppId,f):[];
  const rows=all.filter(r=>venue==='all'||r.venue===venue||(venue==='h2h'&&r.opponentId===g.userClubId)).slice(0,limit||undefined);
  const summary=summarizeHistory(rows);
  const fmt=(n:number|null,d=1)=>n===null?'—':n.toFixed(d);
  const splits=['home','away','neutral'].map(v=>({venue:v,...summarizeHistory(all.filter(r=>r.venue===v))}));
  return <div className="opp__prep">
    <div className="pg-row"><h3 className="pg-h">Historical opposition performance</h3><button type="button" className="pg-link" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide history':'View history'}</button></div>
    {open?<><p className="hm-note">Recorded competitive fixtures earlier than this matchday, from the opposition perspective. Shootouts are counted as draws in regulation-time form. Statistics combine detailed and quick simulations.</p>
      <div className="pg-row" style={{flexWrap:'wrap'}}>
        <TacticalSelect label={tr('Venue / matchup')} value={venue} onChange={setVenue} options={[{value:'all',label:tr('All matches')},{value:'home',label:tr('Home')},{value:'away',label:tr('Away')},{value:'neutral',label:tr('Neutral venue')},{value:'h2h',label:tr('Head-to-head')}]}/>
        <TacticalSelect label={tr('Sample')} value={String(limit)} onChange={v=>setLimit(Number(v))} options={[{value:'5',label:tr('Last 5 competitive matches')},{value:'10',label:tr('Last 10 competitive matches')},{value:'20',label:tr('Last 20 competitive matches')},{value:'0',label:tr('Current season')}]}/>
      </div>
      {rows.length===0?<p className="hm-note">No recorded matches in this selection.</p>:<>
      <div className="training-readiness__grid">
        {Object.entries({'Matches':summary.n,'W / D / L':summary.w+' / '+summary.d+' / '+summary.l,'Goals for / against':summary.gf+' / '+summary.ga,'xG / xGA per match':fmt(summary.xg,2)+' / '+fmt(summary.xga,2),'Possession':fmt(summary.possession)+'%','Pass accuracy':fmt(summary.passAcc)+'%','Shots per match':fmt(summary.shots),'Clean sheets':summary.cleanSheets}).map(([k,v])=><div key={k}><span className="fd-label">{k}</span><strong>{v}</strong></div>)}
      </div>
      <h4>Venue comparison · current season</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Venue</th><th>Played</th><th>W / D / L</th><th>GF / GA</th><th>xG / xGA</th><th>Possession</th></tr></thead><tbody>{splits.map(s=><tr key={s.venue}><td>{s.venue}</td><td>{s.n}</td><td>{s.w} / {s.d} / {s.l}</td><td>{s.gf} / {s.ga}</td><td>{fmt(s.xg,2)} / {fmt(s.xga,2)}</td><td>{s.possession===null?'—':fmt(s.possession)+'%'}</td></tr>)}</tbody></table></div>
      <h4>Recorded tactical tendencies</h4><p className="hm-note">Live snapshots describe the final formation and instructions; quick matches record formation only. Older records are excluded from each tendency rather than guessed.</p>
      {(['formation','passing','press','mentality'] as const).map(k=>{const counts=historicalTendencies(rows,k),n=counts.reduce((sum,[,v])=>sum+v,0);return <div key={k} className="tac-field"><strong>{k} · {n}/{rows.length} recorded</strong><span className="hm-note">{counts.length?counts.map(([v,c])=>v+' ('+c+')').join(' · '):'No recorded data'}</span></div>;})}
      <OppScoreStates report={summarizeScoreStates(rows)}/>
      <h4>Recent match log</h4><div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Date</th><th>Opponent</th><th>Venue</th><th>Result</th><th>xG / xGA</th><th>Possession</th><th>Formation</th></tr></thead><tbody>{rows.map(r=><tr key={r.id}><td>{r.date}</td><td>{g.clubs[r.opponentId]?.short??r.opponentId}</td><td>{r.venue}</td><td>{r.result} {r.gf}–{r.ga}</td><td>{fmt(r.xg,2)} / {fmt(r.xga,2)}</td><td>{r.possession}%</td><td>{r.formation??'—'}</td></tr>)}</tbody></table></div>
      </>}
    </>:null}
  </div>;
}
