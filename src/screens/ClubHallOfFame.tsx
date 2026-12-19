import { useState } from 'react';
import type { ClubLegacyEntry, ClubLegacyTier } from '../engine/club-legacy';
import { tr } from '../i18n';

const TIERS: Record<ClubLegacyTier,string> = {contributor:'Club contributor','fan-favourite':'Fan favourite','club-icon':'Club icon','club-legend':'Club legend'};
export const clubLegacyTierLabel = (tier:ClubLegacyTier) => TIERS[tier];
const STATUS = {active:'At club',former:'Former player',retired:'Retired'};

export default function ClubHallOfFame({entries,onPlayer}: {entries:ClubLegacyEntry[]; onPlayer:(id:string)=>void}) {
  const [all,setAll]=useState(false);
  const eligible=entries.filter(p=>p.apps>=100);
  return <section className="pg-card">
    <h2 className="pg-h">{tr('Hall of fame')}</h2>
    <p className="hm-note">{tr('Players enter after 100 recorded competitive appearances for this club. Legacy ratings reflect service, match ratings and contributions.')}</p>
    {!eligible.length ? <p className="hm-note">{tr('No player has reached 100 recorded club appearances yet.')}</p> : <>
      <div className="pg-stack" style={{gap:8}}>
        {eligible.slice(0,all ? undefined : 10).map(p=><div key={p.playerId} style={{borderBottom:'1px solid var(--fd-border, #ffffff12)',padding:'8px 0'}}>
          <div style={{display:'flex',justifyContent:'space-between',gap:10,alignItems:'baseline'}}>
            <div>
              <button type="button" className="pg-link" onClick={()=>onPlayer(p.playerId)}><strong>{p.name}</strong></button>
              <span className="fd-muted"> · {p.position} · {tr(STATUS[p.status])}</span>
            </div>
            <strong className={p.tier==='club-legend'?'fd-gold':undefined}>{p.score}/100</strong>
          </div>
          <div style={{display:'flex',gap:8,flexWrap:'wrap',marginTop:4}}>
            <strong>{tr(TIERS[p.tier])}</strong>
            <span className="fd-muted">{p.firstYear}–{p.lastYear} · {tr('{0} apps', {0:p.apps})} · {tr('{0} goals', {0:p.goals})} · {tr('{0} assists', {0:p.assists})}{p.cleanSheets ? ' · '+tr('{0} clean sheets', {0:p.cleanSheets}) : ''}</span>
          </div>
          <progress value={p.score} max={100} aria-label={tr('Club legacy rating')} style={{width:'100%',height:5,marginTop:6,accentColor:'var(--fd-accent, #13a89e)'}} />
        </div>)}
      </div>
      {eligible.length>10 && <button type="button" className="pg-link" style={{marginTop:8}} onClick={()=>setAll(v=>!v)}>{tr(all?'Show fewer players':'Show all players')}</button>}
    </>}
  </section>;
}
