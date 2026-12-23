import {AUTOMATION_ACTIONS,AUTOMATION_CONTEXTS,AUTOMATION_SCORES,DEFAULT_AUTOMATION_RULE,MAX_AUTOMATION_RULES,normalizeAutomation,type AutomationPlan,type AutomationRule} from '../engine/tactical-automation';
import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';

export default function AutomationPanel({value,onChange}:{value?:AutomationPlan;onChange:(p:AutomationPlan)=>void}){
  const p=normalizeAutomation(value)??{enabled:false,rules:[]};
  const edit=(i:number,change:Partial<AutomationRule>)=>onChange({...p,rules:p.rules.map((r,j)=>i===j?{...r,...change}:r)});
  const move=(i:number,d:number)=>{const rules=[...p.rules];[rules[i],rules[i+d]]=[rules[i+d],rules[i]];onChange({...p,rules});};
  const opts=(items:readonly {value:string;label:string;desc?:string}[])=>items.map(o=>({value:o.value,label:tr(o.label),detail:o.desc?tr(o.desc):undefined}));
  return <section className="pg-card">
    <div className="tactical-library__head">
      <div><h2 className="pg-h">{tr("Conditional match plan")}</h2><p className="hm-note">{tr("Rules are checked during play. The first matching rule takes priority; when none match, your baseline instructions return.")}</p></div>
      <label className="pg-row"><input type="checkbox" checked={p.enabled} onChange={e=>onChange({...p,enabled:e.target.checked})}/>{tr("Enable automation")}</label>
    </div>
    {p.rules.map((r,i)=><div key={i} className="opp__prep">
      <div className="tactical-library__head"><strong>{tr("Priority {0}",{0:i+1})}</strong><div className="pg-row" style={{flexWrap:'wrap'}}>
        <button type="button" className="tactical-secondary" disabled={i===0} onClick={()=>move(i,-1)}>{tr("Move up")}</button>
        <button type="button" className="tactical-secondary" disabled={i===p.rules.length-1} onClick={()=>move(i,1)}>{tr("Move down")}</button>
        <button type="button" className="pg-link" onClick={()=>onChange({...p,rules:p.rules.filter((_,j)=>i!==j)})}>{tr("Remove")}</button>
      </div></div>
      <div className="pressing-policy-grid">
        <label className="tac-field"><span className="fd-label">{tr("From minute")}</span><input type="number" className="fd-input" min={0} max={90} value={r.after} onChange={e=>{const v=e.target.valueAsNumber;if(Number.isFinite(v))edit(i,{after:Math.min(90,Math.max(0,Math.round(v)))});}}/></label>
        <TacticalSelect label={tr("Score condition")} value={r.score} options={opts(AUTOMATION_SCORES)} onChange={v=>edit(i,{score:v as AutomationRule['score']})}/>
        <TacticalSelect label={tr("Match situation")} value={r.context} options={opts(AUTOMATION_CONTEXTS)} onChange={v=>edit(i,{context:v as AutomationRule['context']})}/>
        <TacticalSelect label={tr("Tactical response")} value={r.action} options={opts(AUTOMATION_ACTIONS)} onChange={v=>edit(i,{action:v as AutomationRule['action']})}/>
      </div>
      <p className="hm-note">{tr(AUTOMATION_ACTIONS.find(a=>a.value===r.action)!.desc)}</p>
    </div>)}
    <div className="tactical-library__head"><span className="hm-note">{p.rules.length}/{MAX_AUTOMATION_RULES}</span><button type="button" className="tactical-secondary" disabled={p.rules.length>=MAX_AUTOMATION_RULES} onClick={()=>onChange({...p,rules:[...p.rules,{...DEFAULT_AUTOMATION_RULE}]})}>{tr("Add rule")}</button></div>
    <p className="hm-note">{tr("Editing team instructions live pauses automation for that match. Saved tactics and the rules themselves are unchanged.")}</p>
  </section>;
}
