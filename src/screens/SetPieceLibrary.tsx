import {useState} from 'react';
import type {GameState} from '../engine/types';
import {CORNERS,FREE_KICKS,ROUTINE_KINDS,activeRoutineKeys} from '../engine/routines';
import {deleteSetPiecePlan,loadSetPiecePlan,renameSetPiecePlan,replaceSetPiecePlan,saveSetPiecePlan,setPiecePlans,validSetPieceName,SET_PIECE_NAME_LIMIT,SET_PIECE_PLAN_LIMIT} from '../engine/set-piece-library';
import {tr} from '../i18n';
import PlanSharing from './PlanSharing';
import {exportSetPieces,readSetPieces,importSetPieces} from '../engine/set-piece-share';
import {formationLabel} from '../engine/match';
import {snapshotSetPieces} from '../engine/set-piece-library';

export default function SetPieceLibrary({g,update}:{g:GameState;update:(fn:(d:GameState)=>void)=>void}){
  const [selection,setSelection]=useState(''),[name,setName]=useState(''),[confirm,setConfirm]=useState<'replace'|'delete'|null>(null),[note,setNote]=useState('');
  const plans=setPiecePlans(g),picked=plans.find(p=>p.name===selection);
  const canCreate=plans.length<SET_PIECE_PLAN_LIMIT&&validSetPieceName(g,name);
  const canRename=!!picked&&validSetPieceName(g,name,picked.name)&&name.trim()!==picked.name;
  const choose=(value:string)=>{setSelection(value);setName('');setConfirm(null);setNote('');};
  const save=(duplicate:boolean)=>{
    if(!canCreate||(duplicate&&!picked))return;
    const trimmed=name.trim(),source=duplicate?picked?.name:undefined;
    update(d=>{saveSetPiecePlan(d,trimmed,source);});
    choose(trimmed);setNote(tr("Snapshot saved."));
  };
  return <div className="sp-routines set-piece-library">
    <div className="tactical-library__head"><div><h3 className="pg-h">{tr("Set-piece plan library")}</h3><p className="hm-note">{tr("Save the complete working setup and recall it before a match. Edits below never overwrite a saved plan automatically.")}</p></div><strong>{plans.length}/{SET_PIECE_PLAN_LIMIT}</strong></div>
    {plans.length?<div className="set-piece-library__cards" role="group" aria-label={tr("Saved set-piece plans")}>
      {plans.map(p=>{
        const layoutCount=ROUTINE_KINDS.filter(k=>p.settings.layouts?.[k]?.length).length;
        const keys=ROUTINE_KINDS.flatMap(k=>activeRoutineKeys(p.settings,k));
        const scores:Record<string,number>=g.routines?.familiarity?.clubId===g.userClubId?g.routines.familiarity.scores:{};
        const knowledge=keys.reduce((n,k)=>n+Math.max(0,Math.min(100,scores[k]??50)),0)/keys.length;
        const flankCount=Object.values(p.settings.cornerVariants??{}).reduce((n,v)=>n+Number(!!v?.attack)+Number(!!v?.defence),0)+Object.values(p.settings.restartVariants??{}).reduce((n,v)=>n+Object.keys(v??{}).length,0);
        return <button key={p.name} type="button" className={'set-piece-library__card'+(picked?.name===p.name?' is-selected':'')} aria-pressed={picked?.name===p.name} onClick={()=>choose(p.name)}>
          <strong>{p.name}</strong><span>{tr(CORNERS.find(o=>o.id===p.settings.corner)?.label??p.settings.corner)} · {tr(FREE_KICKS.find(o=>o.id===p.settings.fk)?.label??p.settings.fk)}</span>
          <div className="set-piece-library__meter"><small>{tr("Custom layouts")} {layoutCount}/6{flankCount?(' · '+tr("Restart flank overrides")+' '+flankCount+'/12'):''}</small><small>{tr("Familiarity")} {Math.round(knowledge)}%</small></div>
          <progress max={100} value={knowledge} aria-label={tr("Familiarity")}/>
        </button>;
      })}
    </div>:<p className="hm-note">{tr("No saved plans yet. Configure your routines, then save the working setup here.")}</p>}
    <div className="tactical-actions">
      <label className="fd-field set-piece-library__name"><span className="fd-label">{tr("Plan name")}</span><input className="fd-input" value={name} maxLength={SET_PIECE_NAME_LIMIT} placeholder={tr("e.g. Aerial threat")} onChange={e=>{setName(e.target.value);setConfirm(null);setNote('');}}/></label>
      <button type="button" className="tactical-primary" disabled={!canCreate} onClick={()=>save(false)}>{tr("Save current setup")}</button>
      {picked&&<><button type="button" className="tactical-secondary" disabled={!canCreate} onClick={()=>save(true)}>{tr("Duplicate selected plan")}</button><button type="button" className="tactical-secondary" disabled={!canRename} onClick={()=>{const trimmed=name.trim();update(d=>{renameSetPiecePlan(d,picked.name,trimmed);});choose(trimmed);setNote(tr("Plan renamed."));}}>{tr("Rename selected plan")}</button></>}
    </div>
    {picked&&<div className="set-piece-library__selection"><div><span className="fd-label">{tr("Selected plan")}</span><strong>{picked.name}</strong></div><div className="tactical-actions">
      <button type="button" className="tactical-primary" onClick={()=>{update(d=>{loadSetPiecePlan(d,picked.name);});setConfirm(null);setNote(tr("Plan loaded into the working setup."));}}>{tr("Load plan")}</button>
      <button type="button" className="tactical-secondary" onClick={()=>setConfirm('replace')}>{tr("Replace with current setup")}</button>
      <button type="button" className="tactical-secondary" onClick={()=>setConfirm('delete')}>{tr("Delete plan")}</button>
    </div></div>}
    {confirm&&picked&&<div className="set-piece-library__selection" role="group" aria-label={tr("Confirm change")}><span>{confirm==='replace'?tr("Overwrite the selected snapshot with the current setup?"):tr("Delete the saved snapshot? Your working setup is unchanged.")}</span><div className="tactical-actions"><button type="button" className="tactical-primary" onClick={()=>{if(confirm==='replace'){update(d=>{replaceSetPiecePlan(d,picked.name);});setNote(tr("Snapshot replaced."));}else{update(d=>{deleteSetPiecePlan(d,picked.name);});choose('');setNote(tr("Snapshot deleted."));}setConfirm(null);}}>{tr("Confirm")}</button><button type="button" className="tactical-secondary" onClick={()=>setConfirm(null)}>{tr("Cancel")}</button></div></div>}
    <PlanSharing exportPlan={()=>exportSetPieces(g,picked??{name:tr("Current set-piece setup"),settings:snapshotSetPieces(g.routines)})} description={tr("Export the selected plan or current setup. Assignments transfer by formation slot, not player identity; unavailable or non-starting players are omitted. Review assignments before loading the imported plan.")} preview={text=>{const p=readSetPieces(text);return p?{name:p.name,detail:formationLabel(p.formation)}:undefined;}} canImport={text=>plans.length<SET_PIECE_PLAN_LIMIT&&!!readSetPieces(text)} importPlan={text=>update(d=>{importSetPieces(d,text);})}/>
    {note&&<p className="hm-note" role="status">{note}</p>}
    <p className="hm-note">{tr("Plans are club-specific. Delivery settings, positioning, specialist assignments and ranked takers are included. Captain and single primary takers remain unchanged. Learning history is shared with the working setup, not copied into snapshots.")}</p>
  </div>;
}
