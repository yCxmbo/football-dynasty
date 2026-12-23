import {formationUsage,scoreStateAdvice,stateRate,stateShare,summarizeScoreStates,type ScoreState} from '../engine/opposition-score-state';
import {formationLabel,isFormation} from '../engine/match';
import {tr} from '../i18n';
type Report=ReturnType<typeof summarizeScoreStates>;
const stateLabel=(s:ScoreState)=>tr(s==='leading'?'Leading':s==='trailing'?'Trailing':'Level');
const rate=(n:number,m:number)=>stateRate(n,m)?.toFixed(2)??'—';
const pct=(n:number,m:number)=>{const share=stateShare(n,m);return share===null?'—':Math.round(share*100)+'%';};
const shapeName=(s:string)=>isFormation(s)?formationLabel(s):s;

export function OppStateAdvice({report}:{report:Report}){
  const advice=scoreStateAdvice(report.states);
  return <div className="opp__prep">
    <h3 className="pg-h">{tr("Observed match preparation advice")}</h3>
    {!advice.length?<p className="hm-note">{tr("No consistent instruction tendency has enough recorded evidence yet. Each suggestion needs at least 3 matches and 90 minutes in that score state.")}</p>:<ul className="opp__advice">{advice.map(a=><li key={a.state+'-'+a.kind}>
      <strong>{stateLabel(a.state)} · {Math.round(a.share*100)}% · {a.minutes} {tr("Minutes")} · {a.matches} {tr("Matches")}</strong>
      <div>{tr(a.kind==='press'?'They often instruct a high press. Consider a direct outlet if this recurs, especially if your buildup is vulnerable.':a.kind==='line'?'They often use a high defensive line. Consider quick runners into the space behind if your squad suits it.':'They often instruct counterattacks. Consider holding supporting players back to preserve defensive cover.')}</div>
    </li>)}</ul>}
    <p className="hm-note">{tr("Advice uses observed instructions, not proof of effectiveness or a prediction. No settings are changed automatically.")}</p>
  </div>;
}
export default function OppScoreStates({report}:{report:Report}){
  const headers=['Score state','Matches','Minutes','Goals for / against','xG for / against per 90','High press','High line','Counter','Base formation usage'];
  return <div className="opp__prep">
    <h4>{tr("Performance by score state")}</h4>
    <p className="hm-note">{tr("{0} of {1} selected matches have score-state tracking.",{0:report.tracked,1:report.played})} {tr("Quick and older matches are excluded. Each simulated step is assigned to its starting score; percentages represent instructed tactics, not measured actions.")}</p>
    {!report.tracked?<p className="hm-note">{tr("Detailed matches played after this update will populate these comparisons.")}</p>:<div className="fd-table-wrap"><table className="fd-table"><thead><tr>{headers.map((h,i)=><th key={h} scope="col" className={i>0&&i<8?'fd-num':undefined}>{tr(h)}</th>)}</tr></thead>
      <tbody>{report.states.map(s=><tr key={s.state}><td><strong>{stateLabel(s.state)}</strong></td><td className="fd-num">{s.matches}</td><td className="fd-num">{s.minutes}</td><td className="fd-num">{s.minutes?s.gf+' – '+s.ga:'—'}</td><td className="fd-num">{rate(s.xg,s.minutes)} – {rate(s.xga,s.minutes)}</td><td className="fd-num">{pct(s.highPress,s.minutes)}</td><td className="fd-num">{pct(s.highLine,s.minutes)}</td><td className="fd-num">{pct(s.counter,s.minutes)}</td><td>{formationUsage(s).map(([shape,n])=><div key={shape}>{shapeName(shape)} · {pct(n,s.minutes)}</div>)}{!s.minutes?'—':null}</td></tr>)}</tbody>
    </table></div>}
    <OppStateAdvice report={report}/>
  </div>;
}
