import MetricCard from '../components/ui/MetricCard';
import { useState } from 'react';
import { FD } from '../ds';
import { nationName } from '../engine/nations';
import { ROLES, developmentBoost, hire, hireRecruitmentScout,dismissRecruitmentScout,maxRecruitmentScouts,scoutSkill, type StaffMember, injuryLengthFactor, maxRatingFor, moraleRecoveryChance, recoveryBonus, scoutPerMatchday, staffWageBill, youthPotentialBonus, type StaffRole } from '../engine/staff';
import type { GameState } from '../engine/types';
import { toCur } from '../store';
import { tr } from '../i18n';

function ScoutProfile({member}:{member:StaffMember}){return <div style={{display:'flex',gap:12,flexWrap:'wrap'}}>{(['current','potential','observation'] as const).map(skill=><span key={skill} title={tr(skill==='current'?'Judging current ability':skill==='potential'?'Judging potential':'Observation')}><small className="fd-muted">{tr(skill==='current'?'Judging current ability':skill==='potential'?'Judging potential':'Observation')}</small> <strong>{scoutSkill(member,skill)}/20</strong></span>)}</div>;}

const stars = (r: number) => Math.max(0.5, Math.round(r / 2) / 2);
const pct = (x: number) => `${x >= 0 ? '+' : ''}${Math.round(x * 100)}%`;

/** What this rating does now, in words. */
function impact(g: GameState, role: StaffRole) {
  switch (role) {
    case 'coach': return `Development ${pct(developmentBoost(g) - 1)}`;
    case 'fitness': return tr("Recovery {0}{1} per day", { 0: recoveryBonus(g) >= 0 ? '+' : '', 1: recoveryBonus(g).toFixed(1) });
    case 'physio': return tr("Injury length {0}", { 0: pct(injuryLengthFactor(g) - 1) });
    case 'scout': return tr("{0}% knowledge a matchday", { 0: scoutPerMatchday(g) });
    case 'youth': return tr("Intake potential {0}{1}", { 0: youthPotentialBonus(g) >= 0 ? '+' : '', 1: Math.round(youthPotentialBonus(g)) });
    case 'assistant': return tr("{0}% weekly morale recovery", { 0: Math.round(moraleRecoveryChance(g) * 100) });
  }
}

export default function Staff({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [role, setRole] = useState<StaffRole>('coach');
  const [note, setNote] = useState('');
  const club = g.clubs[g.userClubId];
  const top = maxRatingFor(club.reputation);
  const cur = g.currency;
  const money = (n: number) => FD.formatMoney(toCur(n, cur), cur);
  const pool = (g.staffPool ?? []).filter((m) => m.role === role);
  const current = g.staff?.[role];
  const scouts=g.recruitmentScouts??[],capacity=maxRecruitmentScouts(g);
  const execute=(action:(d:GameState)=>string|null)=>{let err:string|null=null;update(d=>{err=action(d);});setTimeout(()=>setNote(err??''),0);};
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <div>
        <h1 className="pg-title">{tr("Staff")}</h1>
        <p className="hm-note" style={{ margin: 0 }}>{tr("Staff wages ")}{money(staffWageBill(g))}{tr(" a week. Rated 1–20: 10 is average, better staff help and weaker ones hold the club back. ")}{club.name}{tr(" can attract staff rated up to ")}{top}.</p>
      </div>

      {note&&<p className="fd-warn" role="alert">{tr(note)}</p>}
      <div className="recruit-metrics"><MetricCard label={tr("Staff")} value={Object.values(g.staff??{}).filter(Boolean).length+scouts.length}/><MetricCard label={tr("Recruitment scouts")} value={scouts.length+'/'+capacity} tone="teal"/><MetricCard label={tr("Staff wages per week")} value={money(staffWageBill(g))}/></div>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Department heads")}</h2>
        <div className="fd-table-wrap"><table className="fd-mini staff-table"><thead><tr><th>{tr("Role")}</th><th>{tr("Name")}</th><th>{tr("Rating")}</th><th>{tr("Effect now")}</th><th className="fd-num">{tr("Wage")}</th></tr></thead><tbody>
          {ROLES.map((r) => {
            const m = g.staff?.[r.role];
            return (
              <tr key={r.role} className={r.role === role ? 'is-on' : undefined} onClick={() => { setRole(r.role); setNote(''); }} style={{ cursor: 'pointer' }}>
                <td><button type="button" className="pg-link" aria-pressed={r.role===role} onClick={()=>{setRole(r.role);setNote('');}}><strong>{tr(r.title)}</strong></button><div className="fd-muted" style={{ fontSize: 12 }}>{r.effect}</div></td>
                <td>{m ? <>{m.name}{m.legend ? <span className="fd-tag fd-tag--gold" style={{ marginLeft: 6 }}>{tr("Club legend")}</span> : null}<div className="fd-muted" style={{ fontSize: 12 }}>{nationName(m.nationality)} · {m.age}</div></> : <span className="fd-muted">{tr("Vacant")}</span>}</td>
                <td>{m ? <span title={`${m.rating}/20`}><FD.StarRating value={stars(m.rating)} size={13} /> <span className="fd-muted">{m.rating}</span></span> : '—'}</td>
                <td className="fd-muted">{impact(g, r.role)}</td>
                <td className="fd-num">{m ? money(m.wage) : '—'}</td>
              </tr>
            );
          })}
        </tbody></table></div>
      </section>
      <section className="pg-card"><div className="pg-row"><h2 className="pg-h">{tr("Recruitment department")}</h2><button type="button" className="pg-link" onClick={()=>{setRole('scout');setNote('');}}>{tr("Find scouts")}</button></div>
        {g.staff?.scout&&<div className="pg-row"><div><strong>{g.staff.scout.name}</strong><div className="fd-muted">{tr("Chief scout")}</div><ScoutProfile member={g.staff.scout}/></div><strong>{money(g.staff.scout.wage)}{tr("/wk")}</strong></div>}
        {scouts.map(m=><div key={m.id} className="pg-row" style={{borderTop:'1px solid var(--border)',padding:'12px 0'}}><div><strong>{m.name}</strong><div className="fd-muted">{g.network?.assignments.some(a=>a.scoutId===m.id)?tr("On assignment"):tr("Available for assignment")} · {nationName(m.nationality)}</div><ScoutProfile member={m}/></div><div><strong>{money(m.wage)}{tr("/wk")}</strong><FD.Button size="sm" variant="ghost" onClick={()=>{if(window.confirm(tr("Dismiss this scout for eight weeks of wages?")))execute(d=>dismissRecruitmentScout(d,m.id));}}>{tr("Dismiss")}</FD.Button></div></div>)}
        {!scouts.length&&<p className="hm-note">{tr("Hire additional scouts to run independent recruitment assignments.")}</p>}
      </section>

      <section className="pg-card">
        <h2 className="pg-h">{tr("Candidates · ")}{ROLES.find((r) => r.role === role)!.title}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>
          {current ? tr("Hiring replaces {0} ({1}), who is paid off with eight weeks' wages ({2}).", { 0: current.name, 1: current.rating, 2: money(current.wage * 8) }) : tr("The role is vacant.")} New candidates come onto the market each summer.
        </p>

        {pool.length ? (
          <div className="fd-table-wrap"><table className="fd-mini"><tbody>
            {pool.map((m) => (
              <tr key={m.id}>
                <td>{m.name}{m.legend ? <span className="fd-tag fd-tag--gold" style={{ marginLeft: 6 }} title={tr("A club legend: the fans will love it")}>{tr("Club legend")}</span> : null}<div className="fd-muted" style={{ fontSize: 12 }}>{nationName(m.nationality)} · {m.age}</div></td>
                <td><FD.StarRating value={stars(m.rating)} size={13} /> <span className="fd-muted">{m.rating}</span>{role==='scout'&&<ScoutProfile member={m}/>}</td>
                <td className="fd-num">{money(m.wage)}{tr("/wk")}</td>
                <td style={{ textAlign: 'right' }}>
                  {m.rating > top ? <span className="fd-muted">{tr("Wants a bigger club")}</span>
                    : <FD.Button size="sm" variant={current && m.rating <= current.rating ? 'ghost' : 'primary'} onClick={() => {
                        let err: string | null = null;
                        update((d) => { err = hire(d, m.id); });
                        setTimeout(() => setNote(err ?? ''), 0);
                      }}>{tr(role==='scout'?'Replace chief scout':'Hire')}</FD.Button>}
                  {role==='scout'&&m.rating<=top&&<FD.Button size="sm" variant="secondary" disabled={scouts.length>=capacity} onClick={()=>execute(d=>hireRecruitmentScout(d,m.id))}>{tr("Hire as scout")}</FD.Button>}
                </td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <p className="hm-note">{tr("No candidates for this role until the summer.")}</p>}
      </section>
    </div>
  );
}
