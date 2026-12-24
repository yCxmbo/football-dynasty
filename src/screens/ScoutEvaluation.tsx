import {scoutingEvaluation,type Suitability} from '../engine/scouting-evaluation';
import {tr} from '../i18n';
import {formatDate} from '../engine/fixtures';
import type {GameState,Player} from '../engine/types';
const CONFIDENCE={low:'Low confidence',medium:'Moderate confidence',high:'High confidence',complete:'Fully scouted'};
const FRESHNESS={undated:'Undated report',fresh:'Fresh report',aging:'Aging report',stale:'Stale report'};
const SOURCE={network:'Network assignment',profile:'Player scouting',observation:'Match observation'};
const SUITABILITY:Record<Suitability,string>={unknown:'Insufficient scouting knowledge',upgrade:'Potential starting upgrade',prospect:'Potential long-term prospect',depth:'Likely depth option',review:'Evaluate further',outside:'Outside current shape'};
export default function ScoutEvaluation({g,p}:{g:GameState;p:Player}){
  const r=scoutingEvaluation(g,p);
  return <section className="pg-card" aria-labelledby="player-scout-evaluation">
    <h2 className="pg-h" id="player-scout-evaluation">{tr("Scout evaluation")}</h2>
    <div className="pg-row" style={{justifyContent:'space-between',flexWrap:'wrap'}}><strong>{tr(CONFIDENCE[r.confidence])} · {r.knowledge}%</strong><span className={r.freshness==='stale'?'fd-warn':'fd-muted'}>{tr(FRESHNESS[r.freshness])}{r.lastSeen?' · '+formatDate(r.lastSeen):''}{r.source?' · '+tr(SOURCE[r.source]):''}</span></div>
    <div className="recruit-knowledge" style={{margin:'8px 0'}}><span className="recruit-knowledge__track" aria-hidden="true"><span style={{width:r.knowledge+'%'}}/></span><span>{r.knowledge}%</span></div>
    <p className="hm-note">{tr("Dated reports lose five knowledge points every 30 days after a 60-day grace period. Re-scout to refresh confidence.")}</p>
    <div className="fd-table-wrap"><table className="fd-mini"><tbody><tr><th>{tr("Current ability range")}</th><td>{r.abilityRange.join('–')}</td></tr><tr><th>{tr("Potential range")}</th><td>{r.potentialRange.join('–')}</td></tr><tr><th>{tr("Recruitment suitability")}</th><td>{tr(SUITABILITY[r.suitability])}</td></tr></tbody></table></div>
    {r.knowledge>=60?<><h3 className="pg-h" style={{marginTop:12}}>{tr("Positional strengths")}</h3>
      {r.strengths.length?<ul>{r.strengths.map(a=><li key={a.attribute}>{tr(a.attribute)} · <strong>{a.low===a.high?a.low:a.low+'–'+a.high}</strong></li>)}</ul>:<p className="hm-note">{tr("No confident strengths identified yet.")}</p>}
      <h3 className="pg-h">{tr("Positional weaknesses")}</h3>
      {r.weaknesses.length?<ul>{r.weaknesses.map(a=><li key={a.attribute}>{tr(a.attribute)} · <strong>{a.low===a.high?a.low:a.low+'–'+a.high}</strong></li>)}</ul>:<p className="hm-note">{tr("No confident weaknesses identified yet.")}</p>}
    </>:<p className="hm-note">{tr("Scout to at least 60% knowledge for positional strengths, weaknesses and recruitment suitability.")}</p>}
    <p className="hm-note">{tr("Estimates are based on the current active formation and available knowledge, not guaranteed future performance.")}</p>
  </section>;
}
