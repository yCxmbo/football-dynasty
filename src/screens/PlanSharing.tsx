import {useState} from 'react';
import {tr} from '../i18n';
import {SHARE_LIMIT} from '../engine/share-format';

/** A file or pasted code is validated before an explicit additive import. */
export default function PlanSharing({exportPlan,description,preview,canImport,importPlan}:{exportPlan:()=>string;description:string;preview:(text:string)=>{name:string;detail:string}|undefined;canImport:(text:string)=>boolean;importPlan:(text:string)=>void}){
  const [text,setText]=useState(''),[note,setNote]=useState('');
  const candidate=text.trim()?preview(text):undefined;
  const change=(value:string)=>{setText(value);setNote('');};
  const download=()=>{
    try{
      const data=exportPlan(),url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
      const a=document.createElement('a');a.href=url;a.download='football-dynasty-plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setNote(tr("Plan file prepared."));
    }catch{setNote(tr("Could not export this plan."));}
  };
  const copy=async()=>{
    try{
      const data=exportPlan();
      try{await navigator.clipboard.writeText(data);setNote(tr("Plan code copied."));}
      catch{change(data);setNote(tr("Select and copy the plan code below."));}
    }catch{setNote(tr("Could not export this plan."));}
  };
  return <details className="plan-sharing">
    <summary>{tr("Share or import a plan")}</summary>
    <p className="hm-note">{description}</p>
    <div className="tactical-actions"><button type="button" className="tactical-secondary" onClick={download}>{tr("Download plan file")}</button><button type="button" className="tactical-secondary" onClick={()=>void copy()}>{tr("Copy plan code")}</button></div>
    <label className="fd-field"><span className="fd-label">{tr("Load plan file")}</span><input type="file" className="fd-input" accept=".json,application/json" onChange={async e=>{
      const input=e.currentTarget,file=input.files?.[0];input.value='';if(!file)return;
      if(file.size>SHARE_LIMIT){change('');setNote(tr("Plan file is too large."));return;}
      try{change(await file.text());}catch{change('');setNote(tr("Could not read plan file."));}
    }}/></label>
    <label className="fd-field"><span className="fd-label">{tr("Paste plan code")}</span><textarea className="fd-input plan-sharing__code" rows={4} maxLength={SHARE_LIMIT+1} value={text} onChange={e=>change(e.target.value)} spellCheck={false}/></label>
    {!!text.trim()&&(candidate?<div className="set-piece-library__selection"><div><span className="fd-label">{tr("Import preview")}</span><strong>{candidate.name}</strong><small>{candidate.detail}</small></div><button className="tactical-primary" type="button" disabled={!canImport(text)} onClick={()=>{importPlan(text);change('');setNote(tr("Plan added to your library."));}}>{tr("Import as new plan")}</button>{!canImport(text)&&<p className="hm-note">{tr("Library capacity reached. Remove unused plans or custom formations first.")}</p>}</div>:<p className="fd-warn" role="status">{tr("Invalid or unsupported plan file. Nothing has been changed.")}</p>)}
    {note&&<p className="hm-note" role="status">{note}</p>}
  </details>;
}
