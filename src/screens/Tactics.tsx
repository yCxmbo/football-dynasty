import {automationFormations} from '../engine/tactical-automation';
import { partnershipMap, unitCohesion } from '../engine/partnerships';
import PresetBrowser from './PresetBrowser';
import PresetComparison from './PresetComparison';
import { recommendPresets } from '../engine/preset-suitability';
import { pName } from '../engine/namesakes';
import { RotationCard } from './Rotation';
import SetPieces from './SetPieces';
import PlanSharing from './PlanSharing';
import {exportTactic,readTactic} from '../engine/tactic-share';
import {canImportTactic,importTactic} from '../engine/tactic-import';
import OppReport from './OppReport';
import type { Screen } from './shared';
import { applyPreset, nextUserFixture, setDefFormation, setInstructions, setRole, useTactic } from '../engine/game';
import PhaseReadinessPanel from './PhaseReadinessPanel';
import RouteReadinessPanel from './RouteReadinessPanel';
import InstructionsPanel from './InstructionsPanel';
import TacticalAnalysis from './TacticalAnalysis';
import AutomationPanel from './AutomationPanel';
import MovementPlanPanel from './MovementPlanPanel';
import PressingPolicyPanel from './PressingPolicyPanel';
import TacticsBoard from './TacticsBoard';
import TacticalSelect, { FormationThumbnail, formationOption } from './TacticalSelect';
import FormationDesigner from './FormationDesigner';
import { reviewTactic } from '../engine/review';
import { bestRolesAll, fixRoles } from '../engine/roles';
import { familiarity, formationFamiliarity, renameTactic, saveActive, setPhaseRole, resetPhaseRoles, setTacticPressing, setTacticMovement, setTacticAutomation, preferredBenchIds, toggleTacticBench, resetTacticBench, MAX_TACTIC_BENCH, STYLE_PRESETS, tacticsOf, availableFormations, addTactic, deleteTactic, registerCustomFormation, removeCustomFormation, MAX_TACTICS, MAX_CUSTOM_FORMATIONS } from '../engine/tactics';
import { useState } from 'react';
import { FD } from '../ds';
import { available, formationLabel, slotsOf, type Formation } from '../engine/match';
import { describeInstructions, withDefaults } from '../engine/instructions';
import { bestLineup, recoveryPerDay, squadOf, userLineup } from '../engine/game';
import { EQUIVALENT } from '../engine/world';
import type { GameState, Player } from '../engine/types';
import { tr, trMsg } from '../i18n';

/** Saves made before wide-position equivalents existed still show LW→LM etc. as accomplished. */
const withEquivalents = (p: Player): Player => {
  const positions = { ...p.positions };
  for (const e of EQUIVALENT[p.pos] ?? []) positions[e] ??= 'accomplished';
  return { ...p, positions };
};
const famWord = (f: number) => (f >= 90 ? tr("Fluid") : f >= 70 ? tr("Familiar") : f >= 50 ? tr("Learning") : tr("New to the squad"));
const cond = (p: Player) => Math.round(p.condition ?? 100);

function FitnessRow({ g, p, slot, rotated }: { g: GameState; p: Player; slot?: string; rotated?: boolean }) {
  const c = cond(p);
  const daysTo100 = c >= 100 ? 0 : Math.ceil((100 - c) / recoveryPerDay(g, p));
  return (
    <tr>
      <td>{slot ? <span className="fd-pos">{slot}</span> : null}</td>
      <td><strong>{pName(p)}</strong>{rotated ? <span className="fd-tag fd-tag--warn" style={{ marginLeft: 6 }}>{tr("Rested next match")}</span> : null}{!available(p) ? <span className="fd-tag fd-tag--loss" style={{ marginLeft: 6 }}>{p.injuredFor ? tr("Injured") : tr("Suspended")}</span> : null}</td>
      <td style={{ width: 180 }}><span className="sub-cond"><span className="fd-meter"><span className={`fd-meter__bar fd-meter__bar--${c >= 75 ? 'low' : c >= 60 ? 'medium' : 'high'}`} style={{ width: c + '%' }} /></span><span className={c < 60 ? 'fd-money--neg' : c < 75 ? 'fd-warn' : 'fd-muted'}>{c}%</span></span></td>
      <td className="fd-num fd-muted">{daysTo100 ? `${daysTo100} ${daysTo100 === 1 ? 'day' : 'days'} to full` : tr("Fresh")}</td>
    </tr>
  );
}

export default function Tactics({ g, go, update, onChange, onAutoRotate, liveNote }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void; onChange: (formation: Formation, lineup: string[]) => void; onAutoRotate: (on: boolean) => void; liveNote?: boolean }) {
  const nextFx = nextUserFixture(g);
  const ft = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team');
  const xi = g.lineup.map((id) => g.players[id]).filter(Boolean);
  const preferred=preferredBenchIds(g);
  const priority=new Map(preferred.map((id,i)=>[id,i]));
  const bench = ft.filter((p) => !g.lineup.includes(p.id)).sort((a, b) => (priority.get(a.id)??MAX_TACTIC_BENCH)-(priority.get(b.id)??MAX_TACTIC_BENCH) || Number(available(b)) - Number(available(a)) || b.ability - a.ability);
  const unavailable = xi.filter((p) => !available(p));
  const next = new Set(userLineup(g));
  const cohesion = unitCohesion(g.formation, g.lineup.map(id => g.players[id] ? id : null), Object.fromEntries(xi.map(p => [p.id, partnershipMap(p)])));
  const slots = slotsOf(g.formation);
  const rotateOn = g.autoRotate !== false;
  const tired = xi.filter((p) => cond(p) < 70);
  const ts = tacticsOf(structuredClone({ tactics: g.tactics, formation: g.formation, lineup:g.lineup, roles: g.roles, attFormation: g.attFormation, defFormation: g.defFormation, instructions: g.instructions }) as GameState);
  const fam = familiarity({ ...g, tactics: ts } as GameState);
  const [renaming, setRenaming] = useState(false);
  const [designing,setDesigning]=useState(false);
  const shapes=availableFormations({...g,tactics:ts});
  const options=shapes.map(f=>formationOption(f,famWord(formationFamiliarity(g,f))));
  const phaseOptions=[{value:'',label:tr("Same shape"),formation:g.formation},...options.filter(o=>o.value!==g.formation)];
  const [showRecommendations, setShowRecommendations] = useState(false);
  const recommendations = showRecommendations ? recommendPresets(g, ft) : [];
  return (
    <div className="pg-stack tactics-workspace">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Tactics")}</h1><p className="pg-sub">{tr("Build your match plan, manage squad shapes and fine-tune player instructions.")}</p></div>
        <div className="pg-row" style={{ gap: 8 }}>
          <FD.Button variant="secondary" icon="sim" onClick={() => onChange(g.formation, bestLineup(g))}>{tr("Pick best XI")}</FD.Button>
          <FD.Button variant="secondary" icon="tactics" onClick={() => update((d) => saveActive(d, { roles: bestRolesAll(d.formation, d.lineup.map((id) => d.players[id]), fixRoles(d.formation, d.roles)) }))}>{tr("Pick best roles")}</FD.Button>
        </div>
      </div>
      {liveNote && <p className="tr-window" role="status">{tr("A match is in progress. Changes here apply from the next match; make substitutions from the match screen.")}</p>}
      {unavailable.length > 0 && <p className="fd-money--neg" role="alert">{unavailable.map((p) => p.name).join(', ')} {unavailable.length === 1 ? 'is' : 'are'}{tr(" unavailable and will be replaced automatically. Pick a replacement or use Pick best XI.")}</p>}
      <section className="pg-card tactical-library">
        <header className="tactical-library__head"><div><h2 className="pg-h">{tr("Saved tactics")}</h2><p className="hm-note">{ts.slots.length}/{MAX_TACTICS} · {tr("Select a match plan")}</p></div>
          <div className="tactical-actions">
            <button type="button" className="tactical-primary" disabled={ts.slots.length>=MAX_TACTICS} onClick={()=>{update(d=>{addTactic(d,false);});setRenaming(true);}}>{tr("New tactic")}</button>
            <button type="button" className="tactical-secondary" disabled={ts.slots.length>=MAX_TACTICS} onClick={()=>{update(d=>{addTactic(d,true);});setRenaming(true);}}>{tr("Duplicate")}</button>
          </div>
        </header>
        <div className="tactical-library__cards" role="group" aria-label={tr("Saved tactics")}>
          {ts.slots.map((t,i)=><button type="button" className={'tactical-plan'+(i===ts.active?' is-active':'')} aria-pressed={i===ts.active} key={i} onClick={()=>{setRenaming(false);update(d=>useTactic(d,i));}}>
            <FormationThumbnail formation={t.formation}/><span><strong>{trMsg(t.name)}</strong><small>{formationLabel(t.formation)}</small><small>{famWord(formationFamiliarity(g,t.formation))}</small><small>{i===ts.active||t.lineup?tr("Saved XI"):tr("Automatic XI")}</small></span>{i===ts.active&&<b aria-hidden="true">✓</b>}
          </button>)}
        </div>
        <div className="tactical-library__name">
          {renaming?<input key={ts.active} autoFocus className="fd-input" defaultValue={ts.slots[ts.active].name} aria-label={tr("Tactic name")} maxLength={24}
            onBlur={e=>{const v=e.target.value;update(d=>renameTactic(d,tacticsOf(d).active,v));setRenaming(false);}} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();}}/>:<strong>{trMsg(ts.slots[ts.active].name)}</strong>}
          {!renaming&&<button type="button" className="pg-link" onClick={()=>setRenaming(true)}>{tr("Rename")}</button>}
          <button type="button" className="pg-link tactical-remove" disabled={ts.slots.length<=1} onClick={()=>{if(window.confirm(tr("Delete this tactic?")))update(d=>{deleteTactic(d,tacticsOf(d).active);});}}>{tr("Delete")}</button>
          <div className="tactical-familiarity"><span>{tr("Familiarity")} · {famWord(fam)}</span><strong>{fam}%</strong><progress max={100} value={fam} aria-label={tr("Familiarity")}/></div>
        </div>
        <PlanSharing exportPlan={()=>exportTactic(ts.slots[ts.active])} description={tr("Export the selected tactic with its shapes, roles and instructions. Player selection and familiarity are excluded.")} preview={text=>{const p=readTactic(text);return p?{name:p.name,detail:[p.formation,p.attFormation,p.defFormation].filter((f):f is Formation=>!!f).map(formationLabel).join(' / ')}:undefined;}} canImport={text=>{const p=readTactic(text);return !!p&&canImportTactic(g,p);}} importPlan={text=>update(d=>{importTactic(d,text);})}/>
        <div className="tactical-shapes">
          <TacticalSelect label={tr("Base formation")} value={g.formation} options={options} onChange={v=>update(d=>saveActive(d,{formation:v as Formation}))}/>
          <TacticalSelect label={tr("With the ball")} value={g.attFormation??''} options={phaseOptions} onChange={v=>update(d=>saveActive(d,{attFormation:(v as Formation)||null}))}/>
          <TacticalSelect label={tr("Without the ball")} value={g.defFormation??''} options={phaseOptions} onChange={v=>update(d=>setDefFormation(d,(v as Formation)||null))}/>
          <TacticalSelect label={tr("Start from a style")} value="" placeholder={tr("Choose a style…")} options={STYLE_PRESETS.map(p=>({value:p.id,label:tr(p.name),detail:p.formation+' · '+trMsg(p.desc),formation:p.formation}))} onChange={v=>{const p=STYLE_PRESETS.find(x=>x.id===v);if(p&&window.confirm(tr("Replace {0} with the {1} style ({2})? {3}",{0:ts.slots[ts.active].name,1:p.name,2:p.formation,3:p.desc})))update(d=>applyPreset(d,p.id));}}/>
        </div>
        <div className="tactical-library__footer"><button type="button" className="tactical-secondary" disabled={(ts.customFormations?.length??0)>=MAX_CUSTOM_FORMATIONS} onClick={()=>setDesigning(v=>!v)}>{designing?tr("Close formation editor"):tr("Create custom formation")}</button><span className="hm-note">{ts.customFormations?.length??0}/{MAX_CUSTOM_FORMATIONS} · {tr("Saved custom formations")}</span></div>
        {!!ts.customFormations?.length&&<details className="tactical-custom-manager"><summary>{tr("Manage custom formations")}</summary>{ts.customFormations.map(f=>{
          const used=ts.slots.some(t=>[t.formation,t.attFormation,t.defFormation,...automationFormations(t.automation)].includes(f))||[g.formation,g.attFormation,g.defFormation].includes(f);
          return <div className="tactical-custom-row" key={f}><FormationThumbnail formation={f}/><strong>{formationLabel(f)}</strong><button type="button" className="pg-link" disabled={used} onClick={()=>update(d=>{removeCustomFormation(d,f);})}>{used?tr("In use"):tr("Remove")}</button></div>;
        })}</details>}
      </section>
      {designing&&<FormationDesigner key={g.formation} base={g.formation} onCancel={()=>setDesigning(false)} onSave={f=>{update(d=>{if(registerCustomFormation(d,f)){saveActive(d,{formation:f});}});setDesigning(false);}}/>}
      <TacticsBoard key={ts.active+'|'+g.formation} attFormation={g.attFormation} formation={g.formation} defFormation={g.defFormation} roles={g.roles} attRoles={ts.slots[ts.active].attRoles} defRoles={ts.slots[ts.active].defRoles} xi={g.lineup.map(id=>g.players[id]?withEquivalents(g.players[id]):undefined)} bench={bench.map(withEquivalents)}
        onSwap={(l) => onChange(g.formation, l.slice(0, slots.length))} onRole={(i, r) => update((d) => setRole(d, i, r))} onPhaseRole={(phase,i,r)=>update(d=>setPhaseRole(d,phase,i,r))} onResetPhase={phase=>update(d=>resetPhaseRoles(d,phase))} />

      <MovementPlanPanel tactic={ts.slots[ts.active]} xi={g.lineup} players={g.players} onChange={v=>update(d=>setTacticMovement(d,v))}/>
      <AutomationPanel formations={shapes} value={ts.slots[ts.active].automation} onChange={v=>update(d=>setTacticAutomation(d,v))}/>

      <section className="pg-card tactical-bench-plan">
        <div className="tactical-library__head"><div><h2 className="pg-h">{tr("Matchday bench")} · {trMsg(ts.slots[ts.active].name)}</h2>
          <p className="hm-note">{tr("Choose preferred substitutes for this tactic. Eligible players fill any remaining bench places automatically.")}</p></div>
          <div className="tactical-bench-plan__actions"><strong>{preferred.length}/{MAX_TACTIC_BENCH}</strong><button type="button" className="tactical-secondary" disabled={!preferred.length} onClick={()=>update(resetTacticBench)}>{tr("Automatic bench")}</button></div>
        </div>
        <div className="tactical-bench-plan__grid" role="group" aria-label={tr("Preferred substitutes")}>
          {bench.map(p=>{
            const rank=priority.get(p.id),checked=rank!==undefined;
            return <label key={p.id} className={'tactical-bench-choice'+(checked?' is-preferred':'')}>
              <input type="checkbox" checked={checked} disabled={!checked&&preferred.length>=MAX_TACTIC_BENCH} onChange={()=>update(d=>{toggleTacticBench(d,p.id);})}/>
              <span className="fd-pos">{p.pos}</span><span className="tactical-bench-choice__name"><strong>{pName(p)}</strong><small>{available(p)?cond(p)+'%':p.injuredFor?tr("Injured"):tr("Suspended")}</small></span>
              {checked&&<span className="tactical-bench-choice__rank" aria-hidden="true">{rank+1}</span>}
            </label>;
          })}
        </div>
      </section>
      <TacticOverview g={g} xi={xi} />
      <TacticalAnalysis tactic={ts.slots[ts.active]} xi={g.lineup.map(id=>g.players[id])}/>
      <section className="pg-card"><PhaseReadinessPanel g={g}/></section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Team instructions · ")}{ts.slots[ts.active].name}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>{tr("How the team plays in each phase. Every choice trades something, and many depend on the opponent: hover an option for what it does. Changing several at once costs familiarity until the squad has played them; you can also change them during a match.")}</p>
        <InstructionsPanel value={g.instructions} onChange={(c) => update((d) => setInstructions(d, c))} />
        <RouteReadinessPanel g={g}/>
        <div className="pressing-policy-section">
          <div className="tactical-library__head"><h3 className="pg-h">{tr("Pressing traps and triggers")}</h3><button type="button" className="pg-link" onClick={()=>update(d=>setTacticPressing(d,null))}>{tr("Reset pressing policy")}</button></div>
          <p className="hm-note">{tr("Saved with this tactic. Match preparation can override these settings for one opponent.")}</p>
          <PressingPolicyPanel value={ts.slots[ts.active].pressing} onChange={v=>update(d=>setTacticPressing(d,v))}/>
        </div>
        <p className="hm-note" style={{ marginBottom: 0, fontSize: 12 }}>{describeInstructions(withDefaults(g.instructions))}</p>
      </section>
      <SetPieces g={g} update={update} />
      <div className="tactical-analysis pg-stack">{nextFx && nextFx.comp !== 'friendly' ? <OppReport g={g} f={nextFx} go={go} update={update} /> : null}
      {nextFx && nextFx.comp !== 'friendly' ? <RotationCard g={g} update={update} always /> : null}
      <section className="pg-card">
        <h2 className="pg-h">Tactical cohesion</h2>
        <p className="hm-note">Shared playing time builds partnerships within each tactical unit.</p>
        <div className="training-readiness__grid">
          {Object.entries(cohesion).map(([unit,value]) => <div key={unit}><span className="fd-label">{unit}</span><strong>{Math.round(value*100)}%</strong><progress max={1} value={value} aria-label={unit + ' cohesion'} /></div>)}
        </div>
      </section>
      <section className="pg-card">
        <div className="pg-row"><h2 className="pg-h">Recommended tactical styles</h2><button type="button" className="pg-link" aria-expanded={showRecommendations} onClick={()=>setShowRecommendations(v=>!v)}>{showRecommendations?'Hide recommendations':'Assess squad'}</button></div>
        {showRecommendations ? <><p className="hm-note">Based on available players, role suitability, fitness, formation familiarity and reserve coverage. Scores are estimates, not win probabilities.</p>
        <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Style</th><th>Fit</th><th>Position</th><th>Roles</th><th>Readiness</th><th>Familiarity</th><th>Depth</th><th /></tr></thead><tbody>
          {recommendations.slice(0,3).map(a=><tr key={a.preset.id}><td><strong>{tr(a.preset.name)}</strong> · {a.preset.formation}</td>{[a.score,a.position,a.roles,a.readiness,a.familiarity,a.depth].map((v,i)=><td key={i}>{Math.round(v)}%</td>)}<td><button type="button" className="pg-link" onClick={()=>{if(window.confirm(tr("Replace {0} with the {1} style ({2})? {3}",{0:ts.slots[ts.active].name,1:a.preset.name,2:a.preset.formation,3:a.preset.desc}))) update(d=>applyPreset(d,a.preset.id));}}>Apply</button></td></tr>)}
        </tbody></table></div></> : null}
      </section>
      <PresetBrowser g={g} squad={ft} onApply={p=>{if(window.confirm(tr("Replace {0} with the {1} style ({2})? {3}",{0:ts.slots[ts.active].name,1:p.name,2:p.formation,3:p.desc}))) update(d=>applyPreset(d,p.id));}} />
      <PresetComparison g={g} squad={ft} />
      </div>
      <section className="pg-card">
        <div className="pg-row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
          <div>
            <h2 className="pg-h" style={{ margin: 0 }}>{tr("Fitness")}</h2>
            <p className="hm-note">Players tire during matches and recover a few points a day ({tired.length ? tr("{0} of your starters {1} under 70%", { 0: tired.length, 1: tired.length === 1 ? 'is' : 'are' }) : 'your starters are fit'}). Tired players play worse and get injured more.</p>
          </div>
          <label className="tr-check"><input type="checkbox" checked={rotateOn} onChange={(e) => onAutoRotate(e.target.checked)} />{tr(" Rotate tired players (under 70%) automatically")}</label>
        </div>
        <table className="fd-mini fit-table">
          <tbody>
            {xi.map((p, i) => <FitnessRow key={p.id} g={g} p={p} slot={slots[i]} rotated={rotateOn && !next.has(p.id)} />)}
            <tr><td colSpan={4} className="pg-h" style={{ paddingTop: 12 }}>{tr("Substitutes")}</td></tr>
            {bench.map((p) => <FitnessRow key={p.id} g={g} p={p} />)}
          </tbody>
        </table>
      </section>
    </div>
  );
}

/** The assistant's read of the tactic: balance between the units, role fit, and what stands out. */
function TacticOverview({ g, xi }: { g: GameState; xi: Player[] }) {
  const r = reviewTactic(g.formation, g.roles, xi, g.instructions);
  const units: Array<[string, number]> = [['Defence', r.balance.def], ['Midfield', r.balance.mid], ['Attack', r.balance.att]];
  return (
    <section className="pg-card tac-review" aria-labelledby="tac-review-h">
      <h2 className="pg-h" id="tac-review-h">{tr("Tactic overview")}</h2>
      <div className="tac-review__grid">
        <div>
          <span className="fd-label">{tr("Where the work goes")}</span>
          <div className="tac-balance" role="img" aria-label={units.map(([k, v]) => `${tr(k)} ${v}%`).join(', ')}>
            {units.map(([k, v]) => <span key={k} className={`tac-balance__seg tac-balance__seg--${k.toLowerCase()}`} style={{ flexGrow: v }} title={`${tr(k)} ${v}%`} />)}
          </div>
          <div className="tac-balance__legend">{units.map(([k, v]) => <span key={k}><i className={`tac-balance__key tac-balance__seg--${k.toLowerCase()}`} />{tr(k)} <strong>{v}%</strong></span>)}</div>
          <p className="hm-note">{tr("Role fit: ")}<strong>{r.fit.toFixed(1)}</strong>{tr(" of 5 stars on average. Mentality: ")}<strong>{tr((g.instructions?.mentality ?? 'balanced').replace(/^./, (c) => c.toUpperCase()))}</strong>.</p>
        </div>
        <ul className="tac-notes">
          {r.good.map((t) => <li key={t} className="tac-notes__good"><span className="tac-notes__mark" aria-hidden>+</span><span className="sr-only">{tr("Strength: ")}</span>{t}</li>)}
          {r.warn.map((t) => <li key={t} className="tac-notes__warn"><span className="tac-notes__mark" aria-hidden>!</span><span className="sr-only">{tr("Watch out: ")}</span>{t}</li>)}
        </ul>
      </div>
      {r.misfits.length ? <p className="hm-note" style={{ marginBottom: 0 }}>{tr("Poor fits: ")}{r.misfits.map((m) => `${m.name} as ${m.role} (${m.slot}, ${m.stars}★)`).join(' · ')}</p> : null}
    </section>
  );
}
