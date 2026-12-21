import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { formationLabel, layoutOf, type Formation } from '../engine/match';
import { tr } from '../i18n';

export interface TacticalOption { value: string; label: string; detail?: string; formation?: Formation; icon?: ReactNode }
export function FormationThumbnail({formation}:{formation:Formation}) {
  return <span className="tactical-mini-pitch" aria-hidden="true">{layoutOf(formation).map(([x,y],i)=><i key={i} style={{left:x+'%',top:y+'%'}} className={i===0?'is-keeper':''}/>)}</span>;
}
export function formationOption(formation: Formation, detail?: string): TacticalOption {
  return {value:formation,label:formationLabel(formation),detail,formation};
}
/** Searchable keyboard-accessible menu made of normal buttons. Unlike a native
 * dropdown it can show formations and role explanations consistently. */
export default function TacticalSelect({label,value,options,onChange,placeholder}:{label:string;value:string;options:TacticalOption[];onChange:(value:string)=>void;placeholder?:string}) {
  const [open,setOpen]=useState(false),[query,setQuery]=useState('');
  const root=useRef<HTMLDivElement>(null), trigger=useRef<HTMLButtonElement>(null), search=useRef<HTMLInputElement>(null);
  const id=useId(), current=options.find(o=>o.value===value);
  const filtered=options.filter(o=>(o.label+' '+(o.detail??'')).toLowerCase().includes(query.toLowerCase().trim()));
  const close=()=>{setOpen(false);setQuery('');};
  useEffect(()=>{
    if(!open) return;
    const outside=(e:PointerEvent)=>{if(root.current&&!root.current.contains(e.target as Node)){setOpen(false);setQuery('');}};
    document.addEventListener('pointerdown',outside); search.current?.focus();
    return ()=>document.removeEventListener('pointerdown',outside);
  },[open]);
  return <div className="tactical-select" ref={root} onKeyDown={e=>{
    if(e.key==='Escape'&&open){e.preventDefault();close();trigger.current?.focus();}
    if(e.key==='ArrowDown'&&open&&e.target===search.current){e.preventDefault();root.current?.querySelector<HTMLButtonElement>('.tactical-option')?.focus();}
  }} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget as Node))close();}}>
    <span className="tactical-select__label" id={id+'-label'}>{label}</span>
    <button type="button" ref={trigger} className="tactical-select__trigger" aria-labelledby={id+'-label '+id+'-value'} aria-expanded={open} aria-controls={open?id+'-options':undefined} onClick={()=>open?close():setOpen(true)}>
      {current?.formation&&<FormationThumbnail formation={current.formation}/>}
      <span className="tactical-select__value" id={id+'-value'}><strong>{current?.label??placeholder??tr("Choose…")}</strong>{current?.detail&&<small>{current.detail}</small>}</span>
      <span className="tactical-chevron" aria-hidden="true"/>
    </button>
    {open&&<div className="tactical-select__menu" id={id+'-options'} role="group" aria-label={label}>
      <input ref={search} className="tactical-select__search fd-input" placeholder={tr("Search")} aria-label={label+' — '+tr("Search")} value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="tactical-select__options">{filtered.map(o=><button className={'tactical-option'+(o.value===value?' is-current':'')} type="button" key={o.value} aria-pressed={o.value===value} onClick={()=>{onChange(o.value);close();trigger.current?.focus();}}>
        {o.formation&&<FormationThumbnail formation={o.formation}/>}
        {o.icon}<span><strong>{o.label}</strong>{o.detail&&<small>{o.detail}</small>}</span>{o.value===value&&<b aria-hidden="true">✓</b>}
      </button>)}{!filtered.length&&<p className="hm-note" role="status">{tr("No matches")}</p>}</div>
    </div>}
  </div>;
}
