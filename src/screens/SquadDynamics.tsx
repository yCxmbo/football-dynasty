import CollectiveComplaint from './CollectiveComplaint';
import { crisisEffects, managerSupport, type ManagerStance } from '../engine/manager-support';
import { socialGroups, teammateBond, teammateConflict } from '../engine/dressing-room-influence';
import { mediateTeammates, mediationBlocked, mediationCooldown, MEDIATION_THRESHOLD } from '../engine/teammate-mediation';
import { HappinessStatus } from './PlayerHappiness';
import { pName } from '../engine/namesakes';
import { LeadersCard } from './Leaders';
import { neverGiveUp } from '../engine/game';
import { useState } from 'react';
import { FD } from '../ds';
import { atmosphere, atmosphereWord, canMentor, groupLabel, groups, MAX_MENTORING, squadMoods, startMentoring, stopMentoring, type Tier } from '../engine/dynamics';
import { squadOf } from '../engine/game';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { TeamMeeting } from './Talks';
import { tr } from '../i18n';

const TIERS: Tier[] = ['Team leader', 'Highly influential', 'Influential', 'Other'];
const STANCE: Record<ManagerStance, string> = { supportive: 'Supports manager', neutral: 'Neutral', opposed: 'Opposes manager' };
const moodClass = (score: number) => (score >= 1 ? 'pred-up' : score <= -1 ? 'pred-down' : 'fd-muted');

/** The dressing room: atmosphere, hierarchy and moods, groups, mentoring. */
export default function SquadDynamics({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const moods = squadMoods(g);
  const atm = atmosphere(g, moods);
  const grp = groups(g, moods);
  const name = (id: string) => g.players[id]?.name ?? '?';
  const link = (id: string) => <button type="button" className="pg-link club-name" onClick={() => go('player', id)}>{name(id)}</button>;
  const ft = squadOf(g, g.userClubId);
  const firstTeam = ft.filter(p => p.squad === 'First team');
  const support = g.experimentalIndependentRollover ? managerSupport(g) : undefined;
  const crisis = support ? crisisEffects(g, support) : undefined;
  const social = g.experimentalIndependentRollover ? socialGroups(firstTeam) : [];
  const conflicts = g.experimentalIndependentRollover ? firstTeam.flatMap((a,i) => firstTeam.slice(i+1).map(b => ({ a,b,score:teammateConflict(a,b) })).filter(x => x.score >= MEDIATION_THRESHOLD)).sort((a,b)=>b.score-a.score) : [];
  const mediationDays = g.experimentalIndependentRollover ? mediationCooldown(g) : 0;
  const lastMediation = g.lastMediation?.clubId === g.userClubId ? g.lastMediation : undefined;
  const mentors = ft.filter((p) => p.squad === 'First team' && p.age >= 26).sort((a, b) => (b.attributes.Leadership ?? 0) - (a.attributes.Leadership ?? 0));
  const pupils = ft.filter((p) => p.age <= 21).sort((a, b) => b.potential - a.potential);
  const [mentor, setMentor] = useState('');
  const [pupil, setPupil] = useState('');
  const [note, setNote] = useState('');
  const pairs = g.mentoring ?? [];
  return (
    <div className="pg-stack" style={{ gap: 16, marginTop: 12 }}>
      <TeamMeeting g={g} update={update} />
      <LeadersCard g={g} update={update} />
      <p className="pg-card hm-note" style={{ margin: 0 }}>{neverGiveUp(g) ? tr('✓ Never give up: {0} comebacks this season from behind at 75 minutes. A little more threat late on when behind.', { 0: g.lateShows!.n }) : tr('Comebacks this season from behind at 75 minutes: {0} of 3 for the "never give up" spirit (a little more threat late on when behind).', { 0: g.lateShows?.year === g.year ? g.lateShows.n : 0 })}</p>
      <section className="pg-card">
        <div className="aw-head">
          <h2 className="pg-h" style={{ margin: 0 }}>{tr("Dressing-room atmosphere · ")}{tr(atmosphereWord(atm))}</h2>
          <span className="hm-note" style={{ margin: 0 }}>{atm}/100</span>
        </div>
        <span className="fd-meter fd-meter--wide"><span className={`fd-meter__bar fd-meter__bar--${atm >= 60 ? 'low' : atm >= 40 ? 'medium' : 'high'}`} style={{ width: atm + '%' }} /></span>
        <p className="hm-note" style={{ marginBottom: 0 }}>{tr("Happiness weighted by influence: team leaders count most. A good atmosphere lifts performances a little, a toxic one costs you. Unhappy leaders and unsettled groups spread their mood.")}</p>
      </section>

      {support ? <section className="pg-card">
        <div className="aw-head">
          <h2 className="pg-h" style={{ margin: 0 }}>{tr("Manager support")}</h2>
          <strong className={support.level === 'stable' ? 'fd-muted' : 'pred-down'}>{tr(support.level === 'crisis' ? 'Opposition crisis' : support.level === 'strained' ? 'Growing opposition' : 'Stable dressing room')}</strong>
        </div>
        <div className="pg-grid2" style={{ gap: 8, marginTop: 12 }}>
          <div><span className="fd-muted">{tr("Supports manager")}</span> <strong className="pred-up">{support.counts.supportive}</strong></div>
          <div><span className="fd-muted">{tr("Neutral")}</span> <strong>{support.counts.neutral}</strong></div>
          <div><span className="fd-muted">{tr("Opposes manager")}</span> <strong className="pred-down">{support.counts.opposed}</strong></div>
          <div><span className="fd-muted">{tr("Weighted opposition")}</span> <strong>{Math.round(support.oppositionShare * 100)}%</strong></div>
          <div><span className="fd-muted">{tr("Manager authority")}</span> <strong>{Math.round(support.authority)}/100</strong></div>
          {crisis && crisis.days > 0 ? <div><span className="fd-muted">{tr("Consecutive crisis days")}</span> <strong className="pred-down">{crisis.days}</strong></div> : null}
        </div>
        <span className="fd-meter fd-meter--wide" style={{ marginTop: 8 }}><span className={`fd-meter__bar fd-meter__bar--${support.level === 'stable' ? 'low' : support.level === 'strained' ? 'medium' : 'high'}`} style={{ width: support.oppositionShare * 100 + '%' }} /></span>
        <p className="hm-note">{tr("Captains and influential senior players carry more weight. Persistent opposition triggers an inbox warning.")}</p>
        {crisis && crisis.matchFactor < 1 ? <p className="fd-warn">{tr("Prolonged crisis: match performance modifier −{0}%, with reduced daily morale.", { 0: Math.round((1 - crisis.matchFactor) * 100) })}{crisis.boardPenalty > 0 ? ' ' + tr("Board confidence −{0} points until recovery.", { 0: crisis.boardPenalty }) : ''}</p> : null}
      </section> : null}
      {support ? <CollectiveComplaint g={g} go={go} update={update} /> : null}
      <section className="pg-card">
        <h2 className="pg-h">{tr("Hierarchy and moods")}</h2>
        <div className="mg-scroll"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("Standing")}</th><th>{tr("Mood")}</th><th>{tr("Why")}</th>{support ? <><th>{tr('Player happiness')}</th><th>{tr('Manager stance')}</th></> : null}</tr></thead><tbody>
          {TIERS.flatMap((tier) => moods.filter((m) => m.tier === tier).map((m) => (
            <tr key={m.id}>
              <td>{link(m.id)}{g.players[m.id]?.captain ? <span className="derby-tag">{tr("Captain")}</span> : null}</td>
              <td className="fd-muted">{tier}</td>
              <td className={moodClass(m.score)}><strong>{m.label}</strong></td>
              <td className="fd-muted">{m.reasons.join(' · ') || '—'}</td>
              {support ? <><td>{g.players[m.id] ? <HappinessStatus g={g} p={g.players[m.id]} /> : null}</td><td className={support.stances.get(m.id) === 'opposed' ? 'pred-down' : support.stances.get(m.id) === 'supportive' ? 'pred-up' : 'fd-muted'}>{tr(STANCE[support.stances.get(m.id) ?? 'neutral'])}</td></> : null}
            </tr>
          )))}
        </tbody></table></div>
      </section>

      {g.experimentalIndependentRollover ? <section className="pg-card">
        <h2 className="pg-h">{tr("Social hierarchy")}</h2>
        <p className="hm-note">{tr("Groups develop from mutual friendships during daily simulation.")}</p>
        <div className="mg-scroll"><table className="fd-mini"><thead><tr><th>{tr("Groups")}</th><th>{tr("Player")}</th><th>{tr("Friendship strength")}</th></tr></thead><tbody>
          {social.map(group => <tr key={group.leaderId}>
            <td>{group.kind === 'core' ? tr("Core social group") : group.kind === 'secondary' ? tr("Secondary social group") : tr("Isolated player")}</td>
            <td>{group.members.map(id => <div key={id}>{link(id)} {id === group.leaderId && group.kind !== 'isolated' ? <span className="derby-tag">{tr("Team leader")}</span> : null}</div>)}</td>
            <td>{group.members.length > 1 ? Math.round(100 * group.members.filter(id=>id!==group.leaderId).reduce((sum,id)=>sum+teammateBond(g.players[group.leaderId],g.players[id]),0)/(group.members.length-1))+'%' : '—'}</td>
          </tr>)}
        </tbody></table></div>
        <h3 className="pg-h" style={{marginTop:16}}>{tr("Active teammate conflicts")}</h3>
        <p className="hm-note">{tr("Mediate a conflict to improve the players' friendship. You can hold one mediation every seven game days.")}</p>
        {mediationDays > 0 ? <p className="hm-note">{tr("Next mediation in {0} days", { 0: mediationDays })}</p> : null}
        {lastMediation ? <p className="hm-note" role="status">{tr("Last mediation: {0} and {1}, conflict {2}% to {3}%.", { 0: name(lastMediation.players[0]), 1: name(lastMediation.players[1]), 2: Math.round(lastMediation.before * 100), 3: Math.round(lastMediation.after * 100) })}</p> : null}
        {conflicts.length ? <div className="mg-scroll"><table className="fd-mini"><tbody>{conflicts.map(({a,b,score}) => {
          const blocked = mediationBlocked(g, a.id, b.id);
          return <tr key={a.id+':'+b.id}>
            <td>{link(a.id)} · {link(b.id)}</td>
            <td className="pred-down">{Math.round(score*100)}%</td>
            <td><FD.Button size="sm" disabled={!!blocked} onClick={() => update(d => { mediateTeammates(d, a.id, b.id); })}>{tr("Mediate conflict")}</FD.Button>
              {blocked && mediationDays === 0 ? <div className="hm-note">{tr(blocked)}</div> : null}</td>
          </tr>;
        })}</tbody></table></div> : <p className="hm-note">{tr("No significant teammate conflicts.")}</p>}
      </section> : null}

      <div className="pg-grid2 rec-grid">
        <section className="pg-card">
          <h2 className="pg-h">{tr("Groups")}</h2>
          {grp.length ? (
            <table className="fd-mini"><tbody>
              {grp.map((x) => (
                <tr key={x.name}>
                  <td><strong>{groupLabel(x.name).replace(/^./, (c) => c.toUpperCase())}</strong><div className="fd-muted" style={{ fontSize: 12 }}>{x.members.map(name).join(', ')}</div></td>
                  <td className={moodClass(x.mood >= 1 ? 1 : x.mood <= -1 ? -1 : 0)}>{x.mood >= 1 ? tr("Happy") : x.mood <= -1 ? tr("Unsettled") : tr("Settled")}</td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="hm-note" style={{ margin: 0 }}>{tr("No groups of three or more.")}</p>}
        </section>

        <section className="pg-card">
          <h2 className="pg-h">{tr("Mentoring · ")}{pairs.length} of {MAX_MENTORING}</h2>
          <p className="hm-note" style={{ marginTop: 0 }}>{tr("Pair an experienced player (26 or older) with a youngster (21 or under). The youngster develops a little faster and can pick up his mentor's professionalism, determination and leadership.")}</p>
          {pairs.length ? (
            <table className="fd-mini"><tbody>
              {pairs.map((x) => (
                <tr key={x.pupil}><td>{link(x.mentor)} <span className="fd-muted">mentors</span> {link(x.pupil)}</td><td style={{ textAlign: 'right' }}><button type="button" className="pg-link" onClick={() => update((d) => stopMentoring(d, x.pupil))}>{tr("End")}</button></td></tr>
              ))}
            </tbody></table>
          ) : null}
          {pairs.length < MAX_MENTORING ? (
            <div className="sp-grid" style={{ marginTop: 8 }}>
              <label className="sp-field"><span className="fd-label">{tr("Mentor")}</span>
                <select className="fd-input" value={mentor} onChange={(e) => setMentor(e.target.value)} aria-label={tr("Mentor")}>
                  <option value="">{tr("Choose…")}</option>
                  {mentors.map((p) => <option key={p.id} value={p.id}>{pName(p)} · {p.age}{tr(" · Leadership ")}{p.attributes.Leadership ?? '–'}</option>)}
                </select>
              </label>
              <label className="sp-field"><span className="fd-label">{tr("Youngster")}</span>
                <select className="fd-input" value={pupil} onChange={(e) => setPupil(e.target.value)} aria-label={tr("Youngster")}>
                  <option value="">{tr("Choose…")}</option>
                  {pupils.map((p) => <option key={p.id} value={p.id}>{pName(p)} · {p.age} · {p.squad}</option>)}
                </select>
              </label>
              <div className="sp-field" style={{ justifyContent: 'flex-end' }}>
                <FD.Button size="sm" disabled={!mentor || !pupil} onClick={() => {
                  const err = canMentor(g, mentor, pupil);
                  if (err) { setNote(err); return; }
                  update((d) => { startMentoring(d, mentor, pupil); });
                  setMentor(''); setPupil(''); setNote('');
                }}>{tr("Start mentoring")}</FD.Button>
              </div>
            </div>
          ) : null}
          {note ? <p className="fd-warn" role="status" style={{ marginBottom: 0 }}>{note}</p> : null}
        </section>
      </div>
    </div>
  );
}
