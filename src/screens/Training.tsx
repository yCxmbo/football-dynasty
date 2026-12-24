import { ROUTINE_KINDS, routineKnowledge } from '../engine/routines';
import { projectedTrainingFatigue } from '../engine/training-load';
import PhaseReadinessPanel from './PhaseReadinessPanel';
import { pName } from '../engine/namesakes';
import { FD } from '../ds';
import { squadOf, youthScale, leagueScale } from '../engine/game';
import { useState } from 'react';
import { DAYS, LEARNABLE, PRESETS, SESSIONS, effects, focusOptions, injuryRisk, positionLevel } from '../engine/training';
import { ROLE_BY_ID, ROLES } from '../engine/roles';
import type { Day, GameState, Intensity, Player, SessionType } from '../engine/types';
import { tr } from '../i18n';
import { cantPlayInHouse, playInHouse } from '../engine/inhouse';
import { formatDate } from '../engine/fixtures';
import {coachingPlanOf,coachingDevelopmentFactor,coachingFitnessFactor,coachingRehearsalFactor,coachingWorkload} from '../engine/coaching-plan';

const focusLabel = (f?: string) => (f?.startsWith('role:') ? `${ROLE_BY_ID[f.slice(5)]?.name ?? tr("Role")} (role)` : f);
/** Roles a player could train for: those that can be played in his position, and its wide/central equivalents. */
const rolesForPlayer = (p: Player) => ROLES.filter((r) => r.slots.includes(p.pos) || Object.keys(p.positions).some((x) => r.slots.includes(x) && ['natural', 'accomplished'].includes(p.positions[x])));

function devCard(g: GameState, p: Player) {
  const delta = p.ability - (p.caStart ?? p.ability);
  const changes = Object.entries(p.progress ?? {}).filter(([, d]) => d !== 0).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1])).slice(0, 4)
    .map(([attr, d]) => ({ attr, delta: d, value: p.attributes[attr] }));
  return {
    name: p.name, pos: p.pos, age: p.age, squad: p.squad, contractType: p.contractType, ability: p.ability, potential: p.potential,
    trend: delta >= 2 ? 'up' : delta <= -2 ? 'down' : 'steady', period: 'season', changes, focus: focusLabel(g.training.focus[p.id]),
  };
}

export default function Training({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const t = g.training;
  const e = effects(t);
  const risk = injuryRisk(t);
  const mine = squadOf(g, g.userClubId);
  const developing = mine.filter((p) => p.age <= 24 && p.potential - p.ability >= 5).sort((a, b) => (b.potential - b.ability) - (a.potential - a.ability));
  const [devGroup, setDevGroup] = useState<'all' | 'first' | 'youth'>('all');
  const groupDeveloping = developing.filter((p) => devGroup === 'all' || (devGroup === 'first' ? p.squad === 'First team' : p.squad !== 'First team'));
  const visibleDeveloping = groupDeveloping.slice(0, 9);
  const first = mine.filter((p) => p.squad === 'First team');
  const available = first.filter((p) => p.injuredFor <= 0 && p.suspendedFor <= 0);
  const condition = first.length ? Math.round(first.reduce((sum, p) => sum + (p.condition ?? 100), 0) / first.length) : null;
  const presetName = Object.entries(PRESETS).find(([, w]) => JSON.stringify(w) === JSON.stringify(t.week))?.[0];
  const cycle = (day: Day, i: number) => update((d) => {
    const cur = d.training.week[day][i];
    if (cur === 'match') return;
    const next = SESSIONS[(SESSIONS.indexOf(cur) + 1) % SESSIONS.length] as SessionType;
    d.training.week[day][i] = next;
  });
  return (
    <div className="pg-stack training-page">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Training")}</h1><p className="pg-sub">{tr("Click a session to change it. Harder weeks develop players faster but raise the injury risk; days off keep morale up.")}</p></div>
        <div className="fd-seg" role="radiogroup" aria-label={tr("Training plan")}>
          {Object.keys(PRESETS).map((k) => (
            <button key={k} type="button" role="radio" aria-checked={presetName === k} className={'fd-seg__opt' + (presetName === k ? ' is-on' : '')}
              onClick={() => update((d) => { d.training.week = structuredClone(PRESETS[k]); })}>{tr(k)}</button>
          ))}
        </div>
      </div>
      <section className="pg-card training-readiness">
        <h2 className="pg-h">{tr("First team")} · {tr("Fitness")}</h2>
        <div className="training-readiness__grid">
          <div><span className="fd-label">{tr("Condition")}</span><strong>{condition === null ? '—' : condition + '%'}</strong><span className="training-readiness__track" aria-hidden="true"><span style={{ width: Math.max(0, Math.min(100, condition ?? 0)) + '%' }} /></span></div>
          <div><span className="fd-label">{tr("Players")}</span><strong>{available.length}/{first.length}</strong><span className="hm-note">{tr("First team")}</span></div>
          <div><span className="fd-label">{tr("Injured")}</span><strong>{first.filter((p) => p.injuredFor > 0).length}</strong></div>
          <div><span className="fd-label">{tr("Suspended")}</span><strong>{first.filter((p) => p.suspendedFor > 0).length}</strong></div>
        </div>
      </section>
      {coachingPlanOf(g)&&<section className="pg-card" aria-labelledby="training-coaching-heading">
        <h2 className="pg-h" id="training-coaching-heading">{tr("Coaching plan effects")}</h2>
        <p className="hm-note">{tr("These are the additional assignment-specific multipliers. Manage assignments and workload in Staff.")}</p>
        <div className="fd-table-wrap"><table className="fd-mini"><tbody>{(['attack','defence','midfield','goalkeeping'] as const).map((a,i)=><tr key={a}><th>{tr(['Attacking development','Defensive development','Midfield development','Goalkeeper development'][i])}</th><td>{Math.round((coachingDevelopmentFactor(g,a)-1)*1000)/10}%</td></tr>)}<tr><th>{tr("Fitness supervision")}</th><td>{Math.round((coachingFitnessFactor(g)-1)*1000)/10}% · {tr("Training injury risk")}</td></tr><tr><th>{tr("Opposition preparation")}</th><td>+{Math.round((coachingRehearsalFactor(g)-1)*1000)/10}% · {tr("Rehearsal gain")}</td></tr></tbody></table></div>
        {coachingWorkload(g).some(w=>w.load>w.capacity)&&<p className="fd-warn">{tr("Overloaded coaches are reducing training effectiveness.")}</p>}
      </section>}
      <FD.TrainingSchedule week={t.week} intensity={t.intensity} onIntensityChange={(v: Intensity) => update((d) => { d.training.intensity = v; })}
        onEditSession={(day: Day, i: number) => cycle(day, i)} focus={presetName ? `${presetName} plan` : tr("Custom plan")} />
      <div className="tg-effects training-effects">
        <div className="pg-card"><span className="pg-h">{tr("Development speed")}</span><strong className={e.development >= 1.05 ? 'fd-ok' : e.development < 0.95 ? 'fd-warn' : ''}>{Math.round(e.development * 100)}%</strong><span className="hm-note">{tr("of normal, from technical, fitness and tactical work")}</span></div>
        <div className="pg-card"><span className="pg-h">{tr("Injury risk")}</span><strong className={risk === 'high' ? 'fd-money--neg' : risk === 'medium' ? 'fd-warn' : 'fd-ok'}>{risk === 'high' ? tr("High") : risk === 'medium' ? tr("Some") : tr("Low")}</strong><span className="hm-note">{tr("in matches and in training")}</span></div>
        <div className="pg-card"><span className="pg-h">{tr("Match sharpness")}</span><strong className={e.matchBoost > 1.005 ? 'fd-ok' : ''}>{e.matchBoost >= 1 ? '+' : ''}{((e.matchBoost - 1) * 100).toFixed(1)}%</strong><span className="hm-note">{tr("from match prep, tactics and set pieces")}</span></div>
        <div className="pg-card"><span className="pg-h">{tr("Days off")}</span><strong className={e.restDays === 0 ? 'fd-money--neg' : 'fd-ok'}>{e.restDays}</strong><span className="hm-note">{e.restDays === 0 ? tr("Players will get tired and unhappy") : tr("Rest and recovery keep morale up")}</span></div>
      </div>
      <section className="pg-card">
        <h2 className="pg-h">Tactical movement training</h2>
        <p className="hm-note">Allocate existing tactical sessions to attacking or defensive shape practice. Fit first-team players learn even without match minutes.</p>
        <div className="fd-seg" role="group" aria-label="Tactical movement focus">
          {(['balanced', 'attack', 'defence'] as const).map(f => <button key={f} type="button" aria-pressed={(t.movementFocus ?? 'balanced') === f} className={'fd-seg__opt' + ((t.movementFocus ?? 'balanced') === f ? ' is-on' : '')} onClick={() => update(d => { d.training.movementFocus = f; })}>{f === 'balanced' ? tr("Balanced") : f === 'attack' ? tr("Attack") : tr("Defence")}</button>)}
        </div>
        <PhaseReadinessPanel g={g} details/>
      </section>
      <section className="pg-card">
        <h2 className="pg-h">Set-piece training focus</h2>
        <p className="hm-note">Existing set-piece sessions rehearse your selected routines. Fitness and individual workload influence learning.</p>
        <div className="fd-seg" role="group" aria-label="Set-piece training focus">
          {(['balanced','attack','defence'] as const).map(f=><button key={f} type="button" aria-pressed={(t.setPieceFocus??'balanced')===f} className={'fd-seg__opt'+((t.setPieceFocus??'balanced')===f?' is-on':'')} onClick={()=>update(d=>{d.training.setPieceFocus=f;})}>{f==='balanced'?tr("Balanced"):f==='attack'?tr("Attack"):tr("Defence")}</button>)}
        </div>
        <p className="hm-note">{Object.values(t.week).flat().filter(x=>x==='setpieces').length} set-piece sessions this week</p>
        {ROUTINE_KINDS.map(k=><div key={k} className="pg-row"><span>{{corner:'Attacking corners',fk:'Attacking free kicks',throwIn:'Attacking throw-ins',cornerDefence:'Defending corners',fkDefence:'Defending free kicks',throwDefence:'Defending throw-ins'}[k]}</span><strong>{Math.round(routineKnowledge(g.routines,k,g.userClubId))}%</strong></div>)}
      </section>
      <section className="pg-card">
        <h2 className="pg-h">Individual training workload</h2>
        <p className="hm-note">Reduce training for tired players or increase it for players who can handle more work.</p>
        <div style={{ overflowX: 'auto' }}><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("Condition")}</th><th>Fatigue</th><th>Next week</th><th>Workload</th></tr></thead><tbody>
          {first.map(p => <tr key={p.id}><td>{pName(p)} · {p.pos}</td><td>{Math.round(p.condition ?? 100)}%</td><td>{Math.round(p.trainingFatigue ?? 0)}%</td><td>{Math.round(p.injuredFor > 0 ? Math.max(0,(p.trainingFatigue ?? 0)-8) : projectedTrainingFatigue(t,p))}%</td><td><select className="fd-input" aria-label={p.name + ' training workload'} value={t.individualLoad?.[p.id] ?? 'normal'} onChange={e => { const v=e.target.value as 'light' | 'normal' | 'heavy'; update(d=>{ if (v === 'normal') { if(d.training.individualLoad) delete d.training.individualLoad[p.id]; } else (d.training.individualLoad ??= {})[p.id]=v; }); }}><option value="light">Light</option><option value="normal">Normal</option><option value="heavy">Heavy</option></select></td></tr>)}
        </tbody></table></div>
      </section>
      <InHouseCard g={g} update={update} />
      <section>
        <h2 className="pg-h">{tr("Player development · individual focus")}</h2>
        <p className="hm-note" style={{ marginBottom: 12 }}>{tr("Young players grow every few matchdays. An individual focus puts most of that growth into one attribute, or into a role's key attributes.")}</p>
        <div className="training-development__toolbar">
          <div className="fd-seg" role="group" aria-label={tr("Squad")}>
            {([{ id: 'all', label: tr("All") }, { id: 'first', label: tr("First team") }, { id: 'youth', label: tr("Youth") }] as const).map((group) => <button key={group.id} type="button" className={'fd-seg__opt' + (devGroup === group.id ? ' is-on' : '')} aria-pressed={devGroup === group.id} onClick={() => setDevGroup(group.id)}>{group.label}</button>)}
          </div>
          <span className="fd-muted">{visibleDeveloping.length} / {groupDeveloping.length}</span>
        </div>
        <div className="tg-devs">
          {visibleDeveloping.map((p) => (
            <FD.DevelopmentCard key={p.id} player={devCard(g, p)} scale={p.squad === 'First team' ? leagueScale(g) : youthScale()}
              action={<FD.Select value={t.focus[p.id] ?? ''} label={tr("Individual focus for {0}", { 0: p.name })} options={[{ value: '', label: tr("No focus") }, ...rolesForPlayer(p).map((r) => ({ value: `role:${r.id}`, label: `Role: ${r.name}` })), ...focusOptions(p).filter((a, i, arr) => arr.indexOf(a) === i).map((a) => ({ value: a, label: a }))]}
                onChange={(v: string) => update((d) => { if (v) d.training.focus[p.id] = v; else delete d.training.focus[p.id]; })} />} />
          ))}
        </div>
        {!visibleDeveloping.length ? <p className="hm-note">{tr("No players match.")}</p> : null}
      </section>
      <LearnPosition g={g} update={update} />
    </div>
  );
}

/** Players learning a new position: progress each week until they're accomplished there. */
function LearnPosition({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const squad = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team' || p.squad === 'U21');
  const learn = g.training.learn ?? {};
  const [who, setWho] = useState('');
  const [pos, setPos] = useState('');
  const sel = g.players[who];
  const options = sel ? LEARNABLE.filter((x) => x !== sel.pos && !['accomplished', 'natural'].includes(positionLevel(sel, x)) && (x === 'GK') === (sel.pos === 'GK')) : [];
  return (
    <section className="pg-card" style={{ marginTop: 16 }}>
      <h2 className="pg-h">{tr("Learn a new position")}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr("A player improves at a position week by week, from awkward up to accomplished. Young players, and those with good Decisions and Anticipation, learn faster.")}</p>
      {Object.keys(learn).length ? (
        <table className="fd-mini" style={{ marginBottom: 10 }}><tbody>
          {Object.entries(learn).filter(([id]) => g.players[id]).map(([id, l]) => (
            <tr key={id}>
              <td><strong>{g.players[id].name}</strong> <span className="fd-muted">({g.players[id].pos})</span></td>
              <td>{tr("Learning ")}{l.pos}{tr(" · now ")}{positionLevel(g.players[id], l.pos)}</td>
              <td style={{ width: 140 }}><span className="fd-meter"><span className="fd-meter__bar fd-meter__bar--low" style={{ width: Math.min(100, (l.progress / 8) * 100) + '%' }} /></span></td>
              <td style={{ textAlign: 'right' }}><button type="button" className="pg-link" onClick={() => update((d) => { delete d.training.learn![id]; })}>{tr("Stop")}</button></td>
            </tr>
          ))}
        </tbody></table>
      ) : null}
      <div className="sp-grid">
        <label className="sp-field"><span className="fd-label">{tr("Player")}</span>
          <select className="fd-input" value={who} onChange={(e) => { setWho(e.target.value); setPos(''); }} aria-label={tr("Player to retrain")}>
            <option value="">{tr("Choose…")}</option>
            {squad.filter((p) => !learn[p.id]).map((p) => <option key={p.id} value={p.id}>{pName(p)} · {p.pos}</option>)}
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">{tr("New position")}</span>
          <select className="fd-input" value={pos} disabled={!sel} onChange={(e) => setPos(e.target.value)} aria-label={tr("New position")}>
            <option value="">{tr("Choose…")}</option>
            {options.map((x) => <option key={x} value={x}>{x}{tr(" · now ")}{sel ? positionLevel(sel, x) : ''}</option>)}
          </select>
        </label>
        <div className="sp-field" style={{ justifyContent: 'flex-end' }}>
          <FD.Button size="sm" disabled={!who || !pos} onClick={() => { update((d) => { (d.training.learn ??= {})[who] = { pos, progress: 0 }; }); setWho(''); setPos(''); }}>{tr("Start learning")}</FD.Button>
        </div>
      </div>
    </section>
  );
}
export { DAYS };

/** First team v reserves: a midweek game to sharpen the starters and give the fringe a chance. */
function InHouseCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const why = cantPlayInHouse(g);
  const last = g.inHouse;
  const name = (id: string) => g.players[id]?.name ?? '';
  return (
    <section className="pg-card ih" aria-labelledby="ih-h">
      <div className="ih__text">
        <h2 className="pg-h" id="ih-h">{tr('In-house game')}</h2>
        <p className="hm-note" style={{ margin: 0 }}>{tr('Your first eleven against the next best players in the squad. The starters are a little sharper for the next match, reserves who play well are lifted, and there is a small risk of knocks. One a week, not the day before a match.')}</p>
        {last ? <p className="hm-note" style={{ margin: '8px 0 0' }}>{tr('Last game, {0}: first team {1}–{2} reserves.', { 0: formatDate(last.date), 1: last.score[0], 2: last.score[1] })} {last.impressed.length ? tr('Impressed: {0}.', { 0: last.impressed.map(name).join(', ') }) : ''}</p> : null}
      </div>
      <div className="ih__act">
        <FD.Button icon="play" disabled={!!why} onClick={() => update((d) => { playInHouse(d); })}>{tr('Play an in-house game')}</FD.Button>
        {why ? <span className="hm-note">{tr(why)}</span> : null}
      </div>
    </section>
  );
}
