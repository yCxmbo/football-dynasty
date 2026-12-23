import { estimateRange } from '../engine/opposition-confidence';
import {useState} from 'react';
import {THREAT_DIMENSIONS,rankedThreats,type ThreatId,type PlayerThreat} from '../engine/opposition-threats';
import type {GameState,Fixture} from '../engine/types';
import {fixtureOppositionInstructions,setFixtureOppInstruction,OPP_INSTRUCTION_LIMIT} from '../engine/opposition-plan';
import {tr} from '../i18n';
import type {Screen} from './shared';
type Filter=ThreatId|'all'|'press'|'defence';
export default function OppPlayerThreats({profiles,g,f,go,update,confidence=100}:{confidence?:number;profiles:PlayerThreat[];g:GameState;f:Fixture;go:(s:Screen,id?:string)=>void;update?:(fn:(d:GameState)=>void)=>void}){
  const display=(score:number|null)=>confidence>=75?(score?.toFixed(1)??'—'):estimateRange(score,confidence);
  const [filter,setFilter]=useState<Filter>('all');
  const targets=fixtureOppositionInstructions(g,f);
  const rows=filter==='press'?profiles.filter(p=>p.pressCandidate).sort((a,b)=>a.pressResistance-b.pressResistance):filter==='defence'?profiles.filter(p=>p.defensiveReliability!==null).sort((a,b)=>a.defensiveReliability!-b.defensiveReliability!):filter==='all'?profiles.slice().sort((a,b)=>(b.threats[0]?.score??0)-(a.threats[0]?.score??0)):rankedThreats(profiles,filter).map(x=>x.player);
  return <div className="opp__prep">
    <h3 className="pg-h">Individual player threats</h3>
    <p className="hm-note">Estimated attribute profiles for eligible predicted starters. Higher threat scores indicate stronger capabilities; lower resistance or defensive reliability indicates a potential weakness. Season totals are context, not part of the scores.</p>
    <label className="tac-field"><span className="fd-label">Scouting category</span><select className="fd-input" value={filter} onChange={e=>setFilter(e.target.value as Filter)}>
      <option value="all">All players</option>{THREAT_DIMENSIONS.map(t=><option key={t.id} value={t.id}>{t.label}</option>)}<option value="press">Pressing targets</option><option value="defence">Defensive weaknesses</option>
    </select></label>
    {rows.length===0?<p className="hm-note">No eligible predicted starters match this category.</p>:<div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Player</th><th>Threat / 20</th><th>Press resistance</th><th>Defensive reliability</th><th>Season G / A</th><th>Recommendation</th>{update?<th>Marking</th>:null}</tr></thead><tbody>
    {rows.map(p=>{const threat=filter==='all'||filter==='press'||filter==='defence'?p.threats[0]:p.threats.find(t=>t.id===filter);return <tr key={p.id}><td><button type="button" className="pg-link" onClick={()=>go('player',p.id)}>{p.name}</button><div className="hm-note">{p.slot} · {Math.round(p.condition)}% condition</div></td><td>{threat?<>{threat.label} · <strong>{display(threat.score)}</strong></>:'—'}</td><td className={p.pressCandidate?'pred-up':''}>{display(p.pressResistance)}</td><td>{display(p.defensiveReliability)}</td><td>{p.goals} / {p.assists}<div className="hm-note">{p.apps} apps</div></td><td>{p.recommendation}</td>{update?<td>{p.markCandidate||targets[p.id]==='tight'?<button type="button" className="pg-link" disabled={!targets[p.id]&&Object.keys(targets).length>=OPP_INSTRUCTION_LIMIT} onClick={()=>update(d=>setFixtureOppInstruction(d,f,p.id,targets[p.id]==='tight'?null:'tight'))}>{targets[p.id]==='tight'?tr("Clear marking"):tr("Man-mark")}</button>:'—'}</td>:null}</tr>;})}
    </tbody></table></div>}
    <p className="hm-note">{tr("Manage all individual instructions in Match preparation. Recommendations do not change instructions automatically.")}</p>
  </div>;
}
