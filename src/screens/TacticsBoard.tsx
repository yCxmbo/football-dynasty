import { phaseRolesInXiOrder, type RolePhase } from '../engine/phase-roles';
import { roleMovement } from '../engine/role-movement';
import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { FD } from '../ds';
import { available, fitFor, layoutOf, formationLabel, shapeMap, slotsOf, type Formation } from '../engine/match';
import { DUTY_NAME, fixRoles, compatibleInstructions, individualInstructionConflicts, playerInstructionAllowed, PLAYER_INSTR, ROLE_BY_ID, roleStars, rolesFor, type Duty, type PlayerInstr, type SlotRole } from '../engine/roles';
import type { Player } from '../engine/types';
import { tr } from '../i18n';

import TacticalSelect from './TacticalSelect';

const fitClass = (p: Player | undefined, slot: string) => {
  if (!p) return 'awkward';
  const f = fitFor(p, slot);
  return f >= 1 ? 'natural' : f >= 0.95 ? 'accomplished' : f >= 0.9 ? 'competent' : f >= 0.8 ? 'unconvincing' : 'awkward';
};
const surname = (n: string) => { const i = n.indexOf(' '); return i < 0 ? n : n.slice(i + 1); };
const cond = (p: Player) => Math.round(p.condition ?? 100);

/** Pitch with your eleven, roles and duties; pick a slot to change its role, then another slot or a
    substitute to swap players. */
export default function TacticsBoard({ formation, defFormation, attFormation, roles, attRoles, defRoles, xi, bench, onSwap, onRole, onPhaseRole, onResetPhase }: {
  formation: Formation; defFormation?: Formation; attFormation?: Formation; roles?: SlotRole[]; attRoles?: SlotRole[]; defRoles?: SlotRole[]; xi: Array<Player | undefined>; bench: Player[];
  onSwap: (lineup: string[]) => void; onRole: (index: number, role: SlotRole) => void; onPhaseRole: (phase:RolePhase,index:number,role:SlotRole)=>void; onResetPhase: (phase:RolePhase)=>void;
}) {
  const [sel, setSel] = useState<number | null>(null);
  const [swapMode,setSwapMode] = useState(false);
  const [view, setView] = useState<'base' | 'in' | 'out'>('base');
  const shownFormation = (view === 'out' ? defFormation : view === 'in' ? attFormation : formation) ?? formation;
  const outView = shownFormation !== formation;
  const slots = slotsOf(formation);
  const outMap = outView ? shapeMap(formation, shownFormation) : null;
  const outSlots = outView ? slotsOf(shownFormation) : null;
  const phase:RolePhase|undefined=view==='in'?'attack':view==='out'?'defence':undefined;
  const customized=phase==='attack'?!!attRoles:phase==='defence'?!!defRoles:false;
  const rs = phase ? phaseRolesInXiOrder({formation,attFormation,defFormation,roles,attRoles,defRoles},phase) : fixRoles(formation, roles);
  const setRole=(i:number,r:SlotRole)=>phase?onPhaseRole(phase,outMap?.[i]??i,r):onRole(i,r);
  const pos = outView ? slots.map((_, i) => layoutOf(shownFormation)[outMap![i]]) : layoutOf(formation);
  const movement = roleMovement(rs.map((r, i) => xi[i] ? r : undefined));
  const ids = slots.map((_,i)=>xi[i]?.id??'');
  const pickSlot = (i: number) => {
    if (sel === null || !swapMode) { setSel(i); return; }
    if (sel === i) { setSwapMode(false); return; }
    const l = [...ids]; [l[sel], l[i]] = [l[i], l[sel]];
    onSwap(l); setSel(i); setSwapMode(false);
  };
  const pickBench = (p: Player) => {
    if (sel === null) return;
    const l = [...ids]; l[sel] = p.id;
    onSwap(l); setSwapMode(false);
  };
  const cur = sel !== null ? { slot: outMap?outSlots![outMap[sel]]:slots[sel], p: xi[sel], r: rs[sel] } : null;
  const def = cur ? ROLE_BY_ID[cur.r.role] : undefined;
  return (
    <div className="tb">
      <div className="tb__pitchcol">
      <div className="tb__toolbar"><h2 className="pg-h">{tr("Formation")}</h2><strong>{formationLabel(shownFormation)}</strong><span>{xi.filter(p=>p && available(p)).length}/{slots.length} · {tr("Players")}</span></div>
      <div className="fd-seg tb__view" role="tablist" aria-label={tr("Shape shown")}>
        {(['base', 'in', 'out'] as const).map(phase => <button key={phase} type="button" role="tab" aria-selected={view === phase} className={'fd-seg__opt' + (view === phase ? ' is-on' : '')} onClick={() => setView(phase)}>{phase === 'base' ? tr("Base") + ' · ' + formationLabel(formation) : phase === 'in' ? tr("In possession · ") + formationLabel(attFormation ?? formation) : tr("Out of possession · ") + formationLabel(defFormation ?? formation)}</button>)}
      </div>
      <div className="fd-pitch tb__pitch" role="group" aria-label={tr("Starting eleven, {0}", { 0: formationLabel(shownFormation) })}>
        <svg className="fd-pitch__lines" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">
          <rect x="3" y="3" width="94" height="134" /><line x1="3" y1="70" x2="97" y2="70" /><circle cx="50" cy="70" r="11" />
          <rect x="24" y="3" width="52" height="20" /><rect x="38" y="3" width="24" height="7" /><rect x="24" y="117" width="52" height="20" /><rect x="38" y="130" width="24" height="7" />
        </svg>
        {outView && <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {pos.map(([x,y], i) => {
            const [bx,by] = layoutOf(formation)[i];
            const dx = x-bx, dy = y-by, len = Math.hypot(dx,dy);
            if (!xi[i] || len < 2) return null;
            const ux = dx/len, uy = dy/len;
            const ex = x-ux*2, ey = y-uy*2;
            return <g key={i} stroke="#5eead4" strokeWidth=".65" fill="none" opacity=".8"><path d={`M${bx} ${by} L${ex} ${ey}`} strokeDasharray="2 1.5"/><path d={`M${ex-ux*2-uy} ${ey-uy*2+ux} L${ex} ${ey} L${ex-ux*2+uy} ${ey-uy*2-ux}`}/></g>;
          })}
        </svg>}
        {slots.map((s, i) => {
          const p = xi[i], r = rs[i], shown = outView ? outSlots![outMap![i]] : s, fit = fitClass(p, shown);
          const st = p ? roleStars(p, r.role) : 0;
          return (
            <button key={i} type="button" className={`fd-slot fd-slot--${fit} tb__slot${sel === i ? ' is-selected' : ''}`} style={{ left: pos[i][0] + '%', top: pos[i][1] + '%' }}
              aria-pressed={sel === i} aria-label={`${shown}: ${p ? p.name : 'empty'}, ${ROLE_BY_ID[r.role]?.name} (${DUTY_NAME[r.duty]})${p ? `, ${tr("Fitness")}: ${cond(p)}%` : ''}`} onClick={() => pickSlot(i)}>
              <span className="fd-slot__disc">{p ? p.number : '+'}</span>
              <span className="fd-slot__name">{p ? surname(p.name) : s}</span>
              <span className="fd-slot__pos">{`${ROLE_BY_ID[r.role]?.short}-${r.duty}${r.pi && Object.keys(r.pi).length ? ` +${Object.keys(r.pi).length}` : ''}`}{p && !available(p) ? tr(" · out") : ''}</span>
              {p ? <span className="tb__fitness" aria-hidden="true"><span className={`tb__fitness-fill${cond(p) < 60 ? " is-low" : cond(p) < 75 ? " is-mid" : ""}`} style={{ width: `${Math.max(0, Math.min(100, cond(p)))}%` }} /></span> : null}
              {p ? <span className={'tb__stars tb__stars--' + (st >= 3.5 ? 'good' : st >= 2 ? 'ok' : 'poor')} aria-hidden="true">{'★'.repeat(Math.round(st))}</span> : null}
            </button>
          );
        })}
      </div>
      {phase&&<div className="tactical-phase-state">
        <span>{customized?tr("Independent phase roles"):tr("Inherited role preview")}</span>
        {customized?<button type="button" className="pg-link" onClick={()=>onResetPhase(phase)}>{tr("Reset phase roles")}</button>:null}
        <p className="hm-note">{customized?tr("Changes in this view apply only to this phase."):tr("Edit a role, duty or instruction to customize this phase. Until then the match uses base roles.")}</p>
      </div>}
      {movement.transitionDefence < 1 && <p className="hm-note fd-warn" role="status">Defensive coverage warning: {((1-movement.transitionDefence)*100).toFixed(1)}% defensive strength penalty from forward movements.</p>}
      </div>
      <div className="tb__side">
        {cur && def ? (
          <section className="pg-card tb__role">
            <div className="aw-head"><h3 className="pg-h" style={{ margin: 0 }}>{cur.slot} · {cur.p?.name ?? tr("Empty")}</h3><button type="button" className="pg-link" onClick={() => {setSel(null);setSwapMode(false);}}>{tr("Done")}</button></div>
            {phase&&<p className="hm-note tactical-phase-inspector">{phase==='attack'?tr("In possession"):tr("Out of possession")}</p>}
            <TacticalSelect label={tr("Role")} value={cur.r.role} options={rolesFor(cur.slot).map(r=>({value:r.id,label:tr(r.name),detail:(cur.p?`${roleStars(cur.p,r.id)}★ · `:'')+tr(r.desc)}))} onChange={value=>{const d=ROLE_BY_ID[value];setRole(sel!,{role:d.id,duty:d.duties.includes(cur.r.duty)?cur.r.duty:d.duties[0],pi:compatibleInstructions(d.id,cur.r.pi)});}}/>
            <div className="fd-seg" role="radiogroup" aria-label={tr("Duty")} style={{ marginTop: 8 }}>
              {(['D', 'S', 'A'] as Duty[]).map((d) => (
                <button key={d} type="button" role="radio" aria-checked={cur.r.duty === d} disabled={!def.duties.includes(d)} className={'fd-seg__opt' + (cur.r.duty === d ? ' is-on' : '')} onClick={() => setRole(sel!, { ...cur.r, duty: d })}>{tr(DUTY_NAME[d])}</button>
              ))}
            </div>
            <p className="hm-note" style={{ margin: '8px 0 4px' }}>{tr(def.desc)}</p>
            {cur.p ? (
              <>
                <p className="hm-note" style={{ margin: 0 }}>{tr("Suitability: ")}<FD.StarRating value={roleStars(cur.p, def.id)} size={13} /></p>
                <p className="hm-note tb__keys">{def.keys.map((k) => <span key={k}>{k} <strong>{cur.p!.attributes[k] ?? '–'}</strong></span>)}</p>
              </>
            ) : null}
            <details className="tb__pi" open={!!cur.r.pi && Object.keys(cur.r.pi).length > 0}>
              <summary className="fd-label">{tr("Player instructions")}{cur.r.pi && Object.keys(cur.r.pi).length ? ` (${Object.keys(cur.r.pi).length})` : ''}</summary>
              <div className="tb__pi-actions"><p className="hm-note">{tr("Overrides the selected role in this phase, with skill-dependent trade-offs.")}</p>{cur.r.pi&&Object.keys(cur.r.pi).length>0&&<button type="button" className="pg-link" onClick={()=>setRole(sel!,{role:cur.r.role,duty:cur.r.duty})}>{tr("Reset player instructions")}</button>}</div>
              {individualInstructionConflicts(cur.r.pi).map(w=><p key={w} className="tb__pi-warning" role="status">{w==='risk-movement'?tr("Individual mentality and movement send conflicting signals."):tr("Tight marking and roaming compete for positional freedom.")}</p>)}
              {PLAYER_INSTR.filter(o => playerInstructionAllowed(cur.r.role, o.key)).map((o) => {
                const val = cur.r.pi?.[o.key];
                const skill = cur.p ? o.attr.reduce((x, k) => x + (cur.p!.attributes[k] ?? 10), 0) / o.attr.length : 10;
                const set = (v?: string) => {
                  const pi: PlayerInstr = { ...(cur.r.pi ?? {}) };
                  if (v) (pi as Record<string, string>)[o.key] = v; else delete pi[o.key];
                  setRole(sel!, { role: cur.r.role, duty: cur.r.duty, ...(Object.keys(pi).length ? { pi } : {}) });
                };
                return (
                  <div key={o.key} className="tb__pirow" title={tr(o.desc)}>
                    <span className="tb__pilabel">{tr(o.label)}</span>
                    <div className="fd-seg" role="radiogroup" aria-label={tr(o.label)}>
                      <button type="button" role="radio" aria-checked={!val} className={'fd-seg__opt' + (!val ? ' is-on' : '')} onClick={() => set()}>{tr("Normal")}</button>
                      {o.options.map((x) => <button key={x.value} type="button" role="radio" aria-checked={val === x.value} className={'fd-seg__opt' + (val === x.value ? ' is-on' : '')} onClick={() => set(x.value)}>{tr(x.label)}</button>)}
                    </div>
                    <p className="tb__pi-detail">{tr(o.desc)}</p>
                    {cur.p ? <span className={'tb__pihint ' + (skill >= 13 ? 'pred-up' : skill < 12 ? 'pred-down' : 'fd-muted')}>{o.attr.map((k) => `${k} ${cur.p!.attributes[k] ?? '–'}`).join(', ')}{skill >= 13 ? tr(" · suits him") : skill < 12 ? tr(" · not his strength") : ''}</span> : null}
                  </div>
                );
              })}
            </details>
            <div className="tactical-role-actions"><button type="button" className={swapMode?'tactical-primary':'tactical-secondary'} aria-pressed={swapMode} onClick={()=>setSwapMode(v=>!v)}>{swapMode?tr("Cancel swap"):tr("Swap player")}</button><span className="hm-note">{swapMode?tr("Choose another pitch position or substitute."):tr("Choose a substitute to replace this player.")}</span></div>
          </section>
        ) : <p className="hm-note" style={{ margin: '0 0 8px' }}>{tr("Select a player to inspect roles, duties and instructions.")}</p>}
        <div className="fd-bench tb__bench pg-card" role="region" aria-label={tr("Substitutes")} tabIndex={0}>
          <h4 className="pg-h">{tr("Substitutes")} <span className="tb__bench-count">{bench.length}</span></h4>
          {bench.map((p) => (
            <button key={p.id} type="button" className="fd-bench__row" disabled={sel === null} onClick={() => pickBench(p)}>
              <span className="fd-bench__num">{p.number}</span>
              <span className="fd-bench__name">{pName(p)}<small>{!available(p) ? (p.injuredFor ? tr("Injured") : tr("Suspended")) : `${cond(p)}%`}</small></span>
              <span className="tb__bench-meter" aria-hidden="true"><span className={`tb__fitness-fill${cond(p) < 60 ? " is-low" : cond(p) < 75 ? " is-mid" : ""}`} style={{ width: `${Math.max(0, Math.min(100, cond(p)))}%` }} /></span>
              <span className="fd-pos">{p.pos}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
