import {useState} from 'react';
import {OPP_INSTR} from '../engine/live';
import {fixtureOppositionInstructions,setFixtureOppInstruction,clearFixtureOppInstructions,savedOpponentPlan,canSaveOpponentPlan,saveOpponentPlan,loadOpponentPlan,deleteOpponentPlan,OPP_INSTRUCTION_LIMIT,type OppInstr} from '../engine/opposition-plan';
import type {OppReport} from '../engine/opposition';
import type {GameState,Fixture} from '../engine/types';
import {pName} from '../engine/namesakes';
import {tr} from '../i18n';
import TacticalSelect from './TacticalSelect';

export default function OppositionPlan({g,f,r,update}:{g:GameState;f:Fixture;r:OppReport;update:(fn:(d:GameState)=>void)=>void}){
  const [player,setPlayer]=useState('');
  const [mode,setMode]=useState<OppInstr>('tight');
  const targets=fixtureOppositionInstructions(g,f),saved=savedOpponentPlan(g,f);
  const ids=Object.keys(targets),full=ids.length>=OPP_INSTRUCTION_LIMIT;
  const candidates=r.xi.filter(p=>p.slot!=='GK'&&!targets[p.id]&&g.players[p.id]?.clubId===r.oppId&&g.players[p.id]?.pos!=='GK');
  const extras=Object.values(g.players).filter(p=>p.clubId===r.oppId&&p.pos!=='GK'&&!targets[p.id]&&!candidates.some(x=>x.id===p.id));
  const options=[{value:'',label:tr("Choose a player")},...candidates.map(p=>({value:p.id,label:p.name,detail:p.slot})),...extras.map(p=>({value:p.id,label:pName(p),detail:p.pos+' · '+tr("May not start")}))];
  const selected=options.some(x=>x.value===player)?player:'';
  const modes=OPP_INSTR.map(o=>({value:o.id,label:tr(o.label),detail:tr(o.desc)}));
  return <div className="opp__prep">
    <div className="tactical-library__head"><h3 className="pg-h">{tr("Individual opposition instructions")}</h3><strong>{ids.length}/{OPP_INSTRUCTION_LIMIT}</strong></div>
    <p className="hm-note">{tr("Assign instructions to individual opponents. Effects apply only while the target is on the pitch.")}</p>
    {ids.map(id=><div key={id} className="tac-field"><div className="pg-row"><strong>{pName(g.players[id])}</strong><button type="button" className="pg-link" onClick={()=>update(d=>setFixtureOppInstruction(d,f,id,null))}>{tr("Remove")}</button></div><TacticalSelect label={tr("Instruction")} value={targets[id]} options={modes} onChange={v=>update(d=>setFixtureOppInstruction(d,f,id,v as OppInstr))}/><p className="hm-note">{tr(OPP_INSTR.find(o=>o.id===targets[id])!.desc)}</p></div>)}
    {!full&&<div className="pressing-policy-grid">
      <TacticalSelect label={tr("Target player")} value={selected} options={options} onChange={setPlayer}/>
      <TacticalSelect label={tr("Instruction")} value={mode} options={modes} onChange={v=>setMode(v as OppInstr)}/>
      <button type="button" className="tactical-secondary" disabled={!selected} onClick={()=>{update(d=>setFixtureOppInstruction(d,f,selected,mode));setPlayer('');}}>{tr("Add instruction")}</button>
    </div>}
    <div className="tactical-library__head"><strong>{tr("Saved opponent plan")}</strong><span className="fd-muted">{saved?tr("Saved"):tr("None")}</span></div>
    <p className="hm-note">{tr("Save a plan for this opponent and recall it manually before a future fixture. Departed players are omitted.")}</p>
    <div className="fd-seg" style={{flexWrap:'wrap'}}>
      <button type="button" className="fd-seg__opt" disabled={!canSaveOpponentPlan(g,f)} onClick={()=>{if(!saved||window.confirm(tr("Replace the saved opponent plan?")))update(d=>saveOpponentPlan(d,f));}}>{tr("Save plan")}</button>
      <button type="button" className="fd-seg__opt" disabled={!saved} onClick={()=>{if(!ids.length||window.confirm(tr("Replace this fixture's individual instructions?")))update(d=>loadOpponentPlan(d,f));}}>{tr("Recall plan")}</button>
      <button type="button" className="fd-seg__opt" disabled={!saved} onClick={()=>{if(window.confirm(tr("Delete the saved opponent plan?")))update(d=>deleteOpponentPlan(d,f));}}>{tr("Delete plan")}</button>
      <button type="button" className="fd-seg__opt" disabled={!ids.length} onClick={()=>update(d=>clearFixtureOppInstructions(d,f))}>{tr("Clear instructions")}</button>
    </div>
  </div>;
}
