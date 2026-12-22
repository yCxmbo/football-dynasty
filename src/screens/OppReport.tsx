import { useId, useState } from 'react';
import { oppositionConfidence, confidenceLabel, estimateRange } from '../engine/opposition-confidence';
import OppHistory from './OppHistory';
import { DEFAULT_PRESSING_PLAN, resolvePressingPlan, normalizePressingPolicy, type PressingPlan } from '../engine/pressing-traps';
import { activePressingPolicy } from '../engine/tactics';
import PressingPolicyPanel from './PressingPolicyPanel';
import OppMatchups from './OppMatchups';
import OppRecommendations from './OppRecommendations';
import OppPlayerThreats from './OppPlayerThreats';
import { IDENTITY_LABELS } from '../engine/opposition-identity';
import { forecast } from '../engine/game';
import { describe as describeWeather } from '../engine/weather';
import { refereeFor, strictLabel } from '../engine/referees';
import { FOCUS, focusValue, oppositionReport, rehearsalProgress, rehearsalBoost, setPrep } from '../engine/opposition';
import { layoutOf, formationLabel } from '../engine/match';
import type { Fixture, GameState } from '../engine/types';
import { badgeUrl } from './badge';
import type { Screen } from './shared';
import { tr, trMsg } from '../i18n';

const REPORT_TABS = [
  {id:'overview',label:'Overview'},
  {id:'identity',label:'Tactical identity'},
  {id:'capabilities',label:'Strengths & weaknesses'},
  {id:'players',label:'Individual threats'},
  {id:'matchups',label:'Matchups'},
  {id:'history',label:'Match history'},
  {id:'prep',label:'Match preparation'},
] as const;
type ReportTab=typeof REPORT_TABS[number]['id'];

/** The assistant's report on the next opponent. `compact` shows the essentials only (Home). */
export default function OppReport({ g, f, go, compact, update }: { g: GameState; f: Fixture; go: (s: Screen, id?: string) => void; compact?: boolean; update?: (fn: (d: GameState) => void) => void }) {
  const [tab,setTab]=useState<ReportTab>('overview');
  const uid=useId();
  const r = oppositionReport(g, f);
  const ref = refereeFor(g, f);
  if (!r) return null;
  const opp = g.clubs[r.oppId];
  const confidence = oppositionConfidence(g,f,r.oppId,r.xi.map(x=>x.id));
  const edge = (n: number) => <span className={n >= 4 ? 'pred-up' : n <= -4 ? 'pred-down' : 'fd-muted'}>{n > 0 ? `+${n}` : n}</span>;
  const following = g.formation === r.suggested;
  const prep = g.matchPrep?.fixtureId === f.id ? g.matchPrep : undefined;
  return (
    <section className="pg-card opp">
      <div className="aw-head">
        <h2 className="pg-h" style={{ margin: 0 }}>{tr("Opposition report")}</h2>
        <button type="button" className="pg-link club-cell" onClick={() => go('club', opp.id)}><img className="club-badge" src={badgeUrl(opp)} alt="" />{opp.name}</button>
      </div>
      <p className="hm-note" style={{ margin: '0 0 6px' }}>
        {tr('Form:')} {r.form.length ? <span className="opp__form">{r.form.map((x, i) => <span key={i} className={`fd-form fd-form--${x}`}>{tr(x)}</span>)}</span> : tr('no games yet')}
        {' '}{tr("· Pundits: win ")}{r.odds.win}{tr("% · draw ")}{r.odds.draw}{tr("% · loss ")}{r.odds.loss}%
      </p>
      <p className="hm-note" style={{ margin: '0 0 6px' }}>{tr("Forecast: ")}{trMsg(describeWeather(forecast(g, f)))}</p>
      {ref ? <p className="hm-note" style={{ margin: '0 0 6px' }}>{tr('Referee: {0} ({1})', { 0: ref.name, 1: tr(strictLabel(ref)) })}{strictLabel(ref) === 'strict' ? tr(' · hard tackling costs more cards today') : ''}</p> : null}
      <p className="hm-note" style={{ margin: '0 0 6px' }}>{tr("Our edge: attack v their defence ")}{edge(r.edges.attack)}{tr(" · midfield ")}{edge(r.edges.midfield)}{tr(" · defence v their attack ")}{edge(r.edges.defence)}</p>
      {r.tacticalIdentity ? <p className="hm-note" style={{margin:'6px 0'}}>{r.tacticalIdentity.managerName??'Caretaker'} · {IDENTITY_LABELS[r.tacticalIdentity.identity]} · {r.tacticalIdentity.risk} · {r.tacticalIdentity.flexible?'Adaptable':'System-oriented'}</p>:null}
      <ul className="opp__advice">{r.advice.map((a, i) => <li key={i}>{trMsg(a)}</li>)}</ul>
      <p className="hm-note" style={{ margin: '6px 0 0' }}>
        {tr('Suggested formation: {0}', { 0: '' })}<strong>{r.suggested}</strong> {following ? <span className="pred-up">{tr("(you're using it: a small edge on the day)")}</span> : <span className="fd-muted">{tr("(you're in {0}; {1} for a small edge)", { 0: formationLabel(g.formation), 1: compact ? tr("switch on the Tactics screen") : tr("pick it below") })}</span>}
      </p>
      {!compact ? (
        <>
          <div className="fd-seg" role="tablist" aria-label="Opposition report sections" style={{flexWrap:'wrap',marginTop:12}}
            onKeyDown={e=>{const i=REPORT_TABS.findIndex(t=>t.id===tab);const next=e.key==='ArrowRight'?(i+1)%REPORT_TABS.length:e.key==='ArrowLeft'?(i+REPORT_TABS.length-1)%REPORT_TABS.length:e.key==='Home'?0:e.key==='End'?REPORT_TABS.length-1:-1;if(next<0)return;e.preventDefault();setTab(REPORT_TABS[next].id);const buttons=e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]');buttons[next]?.focus();}}>
            {REPORT_TABS.map(t=><button key={t.id} id={uid+'-'+t.id} type="button" role="tab" aria-selected={tab===t.id} aria-controls={uid+'-panel-'+t.id} tabIndex={tab===t.id?0:-1} className={'fd-seg__opt'+(tab===t.id?' is-on':'')} onClick={()=>setTab(t.id)}>{tr(t.label)}</button>)}
          </div>
          <p className="hm-note" style={{margin:'6px 0'}}>Predicted XI: {formationLabel(r.formation)} · Lineup confidence: {confidenceLabel(confidence.lineup)} · {prep?.focus?'Match focus selected':'No match focus'} · {prep?.pressingPlan?.targets.length??0} pressing targets</p>
          <div role="tabpanel" id={uid+'-panel-overview'} aria-labelledby={uid+'-overview'} tabIndex={0} hidden={tab!=='overview'}>{tab==='overview'?<>
          <div className="opp__prep"><h3 className="pg-h">Scouting confidence</h3><p className="hm-note">Evidence-based estimates, not calibrated probabilities. Recorded match results remain exact.</p><div className="training-readiness__grid">{(['lineup','attributes','tactics'] as const).map(k=><div key={k}><span className="fd-label">{k}</span><strong>{confidenceLabel(confidence[k])} · {confidence[k]}/100</strong><progress max={100} value={confidence[k]} aria-label={k+' scouting confidence'}/></div>)}</div><p className="hm-note">Assistant {confidence.assistant}/20 · Chief scout {confidence.scout}/20 · Player knowledge {confidence.knowledge}% · Recent matches {confidence.matches} · Formation records {confidence.formationRecords} · Instruction records {confidence.instructionRecords}. Existing player scouting assignments improve knowledge; new recorded matches expand the evidence.</p></div>
          {r.danger.length ? <p className="hm-note" style={{ margin: '8px 0 0' }}>{tr("Danger men: ")}{r.danger.map((d, i) => <span key={d.id}>{i ? ', ' : ''}<button type="button" className="pg-link club-name" onClick={() => go('player', d.id)}><strong>{d.name}</strong></button> ({trMsg(d.why)})</span>)}</p> : null}
          <div className="opp__xi">
            <span className="fd-label">{tr("Their likely eleven · ")}{r.formation}</span>
            <div className="opp__pitch" role="img" aria-label={tr('Likely eleven: {0}', { 0: r.xi.map((x) => `${x.name} (${x.slot})`).join(', ') })}>
              {r.xi.map((x, i) => {
                const [left, top] = layoutOf(r.formation)[i] ?? [50, 50];
                const marked = prep?.mark === x.id, danger = r.danger.some((d) => d.id === x.id);
                return <span key={x.id} className={'opp__dot' + (danger ? ' is-danger' : '') + (marked ? ' is-marked' : '')} style={{ left: left + '%', top: (100 - top) + '%' }}><i />{x.name.split(' ').slice(-1)[0]}</span>;
              })}
            </div>
          </div>
          </>:null}</div>
          <div role="tabpanel" id={uid+'-panel-identity'} aria-labelledby={uid+'-identity'} tabIndex={0} hidden={tab!=='identity'}>{tab==='identity'?<>
          {r.tacticalIdentity && confidence.tactics>=50 ? <div className="opp__prep">
            <h3 className="pg-h">Tactical identity forecast</h3>
            <p className="hm-note">Preferred formations: {r.tacticalIdentity.preferred.join(' / ')} · Base: {r.tacticalIdentity.baseFormation} · Expected: {r.tacticalIdentity.formation}</p>
            <p className="hm-note">Estimated pressing capacity: {Math.round(r.tacticalIdentity.capacity*100)}% of neutral. Forecasts reflect the expected squad and your current instructions; actual decisions may differ.</p>
            <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Instruction</th><th>Opening</th><th>Leading at 75′</th><th>Trailing at 75′</th></tr></thead><tbody>
              {(['mentality','passing','tempo','width','approach','press','block','line','onLoss','onWin'] as const).map(k=><tr key={k}><td>{k}</td>{(['opening','leading','trailing'] as const).map(p=><td key={p}>{r.tacticalIdentity![p][k]}</td>)}</tr>)}
            </tbody></table></div>
          </div>:<p className="hm-note">{r.tacticalIdentity?'Detailed instruction forecast withheld: limited scouting evidence.':'Human opponent: no AI identity forecast is available.'}</p>}
          </>:null}</div>
          <div role="tabpanel" id={uid+'-panel-capabilities'} aria-labelledby={uid+'-capabilities'} tabIndex={0} hidden={tab!=='capabilities'}>{tab==='capabilities'?<>
          <div className="opp__prep">
            <h3 className="pg-h">Strengths and weaknesses</h3>
            <p className="hm-note">Estimated attributes of the likely starting elevens, rated out of 20. Opposition ranges widen when scouting confidence is limited. Positive differences favour your team. Scores use different positional groups for each capability; fitness affects endurance and transition threat.</p>
            <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Capability</th><th>Our XI</th><th>Their XI</th><th>Our edge</th></tr></thead><tbody>
              {r.capabilities.map(c=><tr key={c.id}><td>{c.label}</td><td>{c.ours?.toFixed(1)??'—'} <small className="fd-muted">({c.ourSample})</small></td><td>{confidence.attributes>=75?(c.theirs?.toFixed(1)??'—'):estimateRange(c.theirs,confidence.attributes)} <small className="fd-muted">({c.theirSample})</small></td><td className={c.edge===null?'fd-muted':c.edge>=1?'pred-up':c.edge<=-1?'pred-down':'fd-muted'}>{c.edge===null?'—':confidence.attributes<75?'Estimated':(c.edge>0?'+':'')+c.edge.toFixed(1)}</td></tr>)}
            </tbody></table></div>
            <p className="hm-note">Numbers in parentheses indicate players included in each assessment. Set-piece delivery uses the two highest-rated available specialists; this is an attribute estimate, not recorded conversion.</p>
            {r.tacticalExposure.length>0?<><h4>Likely tactical exposures</h4><ul className="opp__advice">{r.tacticalExposure.map(note=><li key={note}>{note}</li>)}</ul></>:null}
          </div>
          </>:null}</div>
          <div role="tabpanel" id={uid+'-panel-players'} aria-labelledby={uid+'-players'} tabIndex={0} hidden={tab!=='players'}>{tab==='players'?<>
          <OppPlayerThreats confidence={confidence.attributes} profiles={r.playerThreats} g={g} f={f} go={go} update={update} />
          </>:null}</div>
          <div role="tabpanel" id={uid+'-panel-matchups'} aria-labelledby={uid+'-matchups'} tabIndex={0} hidden={tab!=='matchups'}>{tab==='matchups'?<OppMatchups g={g} report={r} confidence={confidence} update={update}/>:null}</div>
          <div role="tabpanel" id={uid+'-panel-history'} aria-labelledby={uid+'-history'} tabIndex={0} hidden={tab!=='history'}>{tab==='history'?<>
          <OppHistory g={g} f={f} oppId={r.oppId} defaultOpen />
          {r.meetings.length ? <p className="hm-note" style={{ margin: '8px 0 0' }}>{tr("This season: ")}{r.meetings.join(' · ')}</p> : null}
          </>:null}</div>
          <div role="tabpanel" id={uid+'-panel-prep'} aria-labelledby={uid+'-prep'} tabIndex={0} hidden={tab!=='prep'}>{tab==='prep'?<>
          <OppRecommendations g={g} report={r} update={update} defaultOpen />
          {!update?<p className="hm-note">Match preparation controls are available on the Tactics screen.</p>:null}
          {update ? <><Prep g={g} f={f} r={r} update={update} /><PressingPrep g={g} f={f} r={r} update={update} /></> : null}
          </>:null}</div>
        </>
      ) : null}
    </section>
  );
}

/** Match preparation: where to focus, and who to man-mark. */
function Prep({ g, f, r, update }: { g: GameState; f: Fixture; r: NonNullable<ReturnType<typeof oppositionReport>>; update: (fn: (d: GameState) => void) => void }) {
  const prep = g.matchPrep?.fixtureId === f.id ? g.matchPrep : undefined;
  const candidates = [...r.danger.map((d) => ({ id: d.id, name: d.name, why: r.xi.some((x) => x.id === d.id) ? d.why : tr("{0}; may not start", { 0: d.why }) })), ...r.xi.filter((x) => x.slot !== 'GK' && !r.danger.some((d) => d.id === x.id)).map((x) => ({ id: x.id, name: x.name, why: x.slot }))];
  const pct = (v: number) => { const d = Math.round((v - 1) * 1000) / 10; return d > 0 ? `+${d}%` : `${d}%`; };
  return (
    <div className="opp__prep">
      <span className="fd-label">{tr("Match prep")}</span>
      <div className="fd-seg opp__focus" role="radiogroup" aria-label={tr("Focus")}>
        <button type="button" role="radio" aria-checked={!prep?.focus} className={'fd-seg__opt' + (!prep?.focus ? ' is-on' : '')} onClick={() => update((d) => setPrep(d, f.id, { focus: null }))}>{tr("No focus")}</button>
        {FOCUS.map((x) => {
          const e = r.edges[x.edge], v = focusValue(e);
          return <button key={x.id} type="button" role="radio" aria-checked={prep?.focus === x.id} className={'fd-seg__opt' + (prep?.focus === x.id ? ' is-on' : '')} title={tr("{0} Our edge here: {1}{2}. Worth {3} on the day.", { 0: tr(x.desc), 1: e > 0 ? '+' : '', 2: e, 3: pct(v) })} onClick={() => update((d) => setPrep(d, f.id, { focus: x.id }))}>{tr(x.label)}</button>;
        })}
      </div>
      {prep?.focus ? (() => { const x = FOCUS.find((y) => y.id === prep.focus)!; const e = r.edges[x.edge]; return <p className={'hm-note ' + (e >= 4 ? 'pred-up' : e < 0 ? 'pred-down' : '')} style={{ margin: 0 }}>{e >= 4 ? tr("Good call: we have the edge there (+{0}). Worth {1}.", { 0: e, 1: pct(focusValue(e)) }) : e < 0 ? tr("Risky: they are stronger there ({0}). Costs {1}.", { 0: e, 1: pct(focusValue(e)) }) : tr("Little in it there ({0}{1}): a small gain at best.", { 0: e > 0 ? '+' : '', 1: e })}</p>; })() : null}
      {prep?.focus ? <div className="tac-field"><span className="fd-label">Opponent-specific rehearsal · {Math.round(rehearsalProgress(g,f,r))}%</span><progress max={100} value={rehearsalProgress(g,f,r)} aria-label="Opponent-specific rehearsal" /><p className="hm-note" style={{ margin: 0 }}>Expected shape: {r.formation} · Rehearsal bonus: {pct(rehearsalBoost(g,f,r))}. Match preparation sessions build progress while this focus and formation remain selected.</p></div> : null}
      <label className="tac-field"><span className="fd-label">{tr("Man-mark")}</span>
        <select className="fd-input" value={prep?.mark ?? ''} aria-label={tr("Man-mark a player")} onChange={(e) => { const v = e.target.value; update((d) => setPrep(d, f.id, { mark: v || null })); }}>
          <option value="">{tr("Nobody")}</option>
          {candidates.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.why})</option>)}
        </select>
      </label>
      {prep?.mark ? <p className="hm-note" style={{ margin: 0 }}>{tr("He'll get far fewer chances, but tying up one of ours costs a little elsewhere (−0.5%). Worth it against a player who scores the goals.")}</p> : null}
    </div>
  );
}

function PressingPrep({g,f,r,update}:{g:GameState;f:Fixture;r:NonNullable<ReturnType<typeof oppositionReport>>;update:(fn:(d:GameState)=>void)=>void}){
  const override=g.matchPrep?.fixtureId===f.id?g.matchPrep.pressingPlan:undefined;
  const plan=resolvePressingPlan(activePressingPolicy(g),override)??DEFAULT_PRESSING_PLAN;
  const set=(change:Partial<PressingPlan>)=>update(d=>{
    const prep=d.matchPrep?.fixtureId===f.id?d.matchPrep:{fixtureId:f.id};
    const base=resolvePressingPlan(activePressingPolicy(d),prep.pressingPlan)??DEFAULT_PRESSING_PLAN;
    prep.pressingPlan={...base,...change};
    d.matchPrep=prep;
  });
  const candidates=r.playerThreats.slice().sort((a,b)=>a.pressResistance-b.pressResistance);
  const targets=plan.targets.filter(id=>candidates.some(p=>p.id===id));
  return <div className="opp__prep">
    <h3 className="pg-h">Pressing traps and targets</h3>
    <p className="hm-note">Fixture-specific pressure reduces opposition midfield control and passing accuracy, but adds fatigue. A high line can expose you to quick transitions. Targets only affect play while on the pitch.</p>
    <p className="hm-note">{override?tr("Fixture pressing override"):tr("Using saved tactic pressing policy")}</p>
    <PressingPolicyPanel value={plan} onChange={set}/>
    <span className="fd-label">Targeted pressing (maximum two)</span>
    {candidates.map(p=><label key={p.id} className="pg-row" style={{justifyContent:'space-between'}}><span>{p.name} · {p.slot} · resistance {p.pressResistance.toFixed(1)}/20{p.pressCandidate?' · Suggested':''}</span><input type="checkbox" checked={targets.includes(p.id)} disabled={!targets.includes(p.id)&&targets.length>=2} onChange={e=>set({targets:e.target.checked?[...targets,p.id]:targets.filter(id=>id!==p.id)})}/></label>)}
    <button type="button" className="pg-link" onClick={()=>set({targets:candidates.filter(p=>p.pressCandidate).slice(0,2).map(p=>p.id)})}>Select suggested targets</button>
    <button type="button" className="pg-link" onClick={()=>set({...normalizePressingPolicy(),targets:[]})}>{tr("Clear pressing plan")}</button>
    {override&&<button type="button" className="pg-link" onClick={()=>update(d=>{if(d.matchPrep?.fixtureId===f.id)delete d.matchPrep.pressingPlan;})}>{tr("Use saved pressing policy")}</button>}
  </div>;
}
