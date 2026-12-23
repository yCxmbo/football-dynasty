import {AUTOMATION_ACTIONS,AUTOMATION_CONTEXTS,AUTOMATION_SCORES,DEFAULT_AUTOMATION_RULE,MAX_AUTOMATION_RULES,automationResponse,normalizeAutomation,type AutomationPlan,type AutomationRule} from '../engine/tactical-automation';
import {DEFAULT_INSTRUCTIONS,INSTRUCTION_OPTIONS,type Instructions} from '../engine/instructions';
import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';

export default function AutomationPanel({value,onChange}:{value?:AutomationPlan;onChange:(p:AutomationPlan)=>void}){
  const p=normalizeAutomation(value)??{enabled:false,rules:[]};
  const edit=(i:number,change:Partial<AutomationRule>)=>onChange({...p,rules:p.rules.map((r,j)=>i===j?{...r,...change}:r)});
  const chooseAction=(i:number,action:AutomationRule['action'])=>{
    const rules=p.rules.map((r,j)=>{
      if(i!==j||r.action===action)return r;
      const rest={...r};delete rest.change;
      return {...rest,action,...(action==='custom'?{change:automationResponse(r)}:{})};
    });
    onChange({...p,rules});
  };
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
        <TacticalSelect label={tr("Tactical response")} value={r.action} options={opts(AUTOMATION_ACTIONS)} onChange={v=>chooseAction(i,v as AutomationRule['action'])}/>
      </div>
      <p className="hm-note">{tr(AUTOMATION_ACTIONS.find(a=>a.value===r.action)!.desc)}</p>
      {r.action==='custom'&&<CustomResponse value={r.change??{}} onChange={change=>edit(i,{change})}/>}
    </div>)}
    <div className="tactical-library__head"><span className="hm-note">{p.rules.length}/{MAX_AUTOMATION_RULES}</span><button type="button" className="tactical-secondary" disabled={p.rules.length>=MAX_AUTOMATION_RULES} onClick={()=>onChange({...p,rules:[...p.rules,{...DEFAULT_AUTOMATION_RULE}]})}>{tr("Add rule")}</button></div>
    <p className="hm-note">{tr("Editing team instructions live pauses automation for that match. Saved tactics and the rules themselves are unchanged.")}</p>
  </section>;
}

function CustomResponse({value,onChange}:{value:Partial<Instructions>;onChange:(v:Partial<Instructions>)=>void}){
  const selected=INSTRUCTION_OPTIONS.filter(o=>value[o.key]!==undefined);
  const unused=INSTRUCTION_OPTIONS.filter(o=>value[o.key]===undefined);
  const change=(key:keyof Instructions,v:string)=>{
    const next={...value};
    if(v==='')delete next[key];else Object.assign(next,{[key]:v});
    onChange(next);
  };
  return <div className="tac-field">
    <div className="tactical-library__head"><strong>{tr("Instruction overrides")}</strong><span className="fd-muted">{selected.length}/{INSTRUCTION_OPTIONS.length}</span></div>
    {selected.length===0&&<p className="hm-note">{tr("No overrides. This rule keeps the baseline instructions and still takes priority over lower rules.")}</p>}
    <div className="pressing-policy-grid">
      {selected.map(o=><TacticalSelect key={o.key} label={tr(o.label)} value={String(value[o.key])} options={[{value:'',label:tr("Keep baseline")},...o.options.map(v=>({value:v.value,label:tr(v.label),detail:tr(v.desc)}))]} onChange={v=>change(o.key,v)}/>)}
      {unused.length>0&&<TacticalSelect label={tr("Add instruction override")} value="" placeholder={tr("Choose an instruction")} options={unused.map(o=>({value:o.key,label:tr(o.label),detail:tr(o.phase)}))} onChange={v=>{const opt=unused.find(o=>o.key===v);if(opt)change(opt.key,String(DEFAULT_INSTRUCTIONS[opt.key]??opt.options[0].value));}}/>}
    </div>
  </div>;
}
