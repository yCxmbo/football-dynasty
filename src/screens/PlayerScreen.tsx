import RetiredPlayerProfile from './RetiredPlayerProfile';
import { currentRetirementPlan } from '../engine/retirement-plans';
import PlayerClubLegacy from './PlayerClubLegacy';
import CareerMilestones from './CareerMilestones';
import PlayerHappiness from './PlayerHappiness';
import { settlingDaysRemaining, settlingLoad } from '../engine/player-adaptation';
import { dateOf } from '../engine/windows';
import { pName } from '../engine/namesakes';
import { compareIds, toggleCompare } from './compareStore';
import { buyBackFor, clauseLines } from '../engine/deals';
import { PlayerTalk } from './Talks';
import DevelopmentChart from './DevelopmentChart';
import PlayerOverview from './PlayerOverview';
import ScoutEvaluation from './ScoutEvaluation';
import { useState } from 'react';
import { FD } from '../ds';
import { wantsOut } from '../engine/contracts';
import { TRAIT_TEXT, traitsOf } from '../engine/traits';
import { toCur } from '../store';
import { canLoanOut, loanDestinations, loanIn, loanInVerdict, loanOut, recall } from '../engine/loans';
import { borrowerWage, loanBorrowerShare, LOAN_WAGE_SHARES } from '../engine/loan-wages';
import { badgeUrl } from './badge';
import { leagueScale, youthScale } from '../engine/game';
import { MAX_SCOUTING, activateBuyBack, knowledgeOf, windowOpen } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { loanClauseText, profileData, type Screen } from './shared';
import { nationName } from '../engine/nations';
import { tr } from '../i18n';
import { canStartLanguageCourse, communicationScore, languageCourseDays, startLanguageCourse, stopLanguageCourse, workingLanguage } from '../engine/player-communication';
import { integrationMentorOptions, setIntegrationMentor } from '../engine/adaptation-mentoring';
import { holdIntegrationMeeting, integrationMeetingCooldown } from '../engine/integration-feedback';
import { AgentLine } from './Agents';
import { GoalLine } from './Goals';
import { ManagerDealCard } from './ManagerDeals';
import { otherManagersPlayer } from '../engine/managerdeals';

export interface PlayerActions { promote: (id: string) => void; scout: (id: string) => void; shortlist: (id: string) => void; transferList: (id: string) => void }

export default function PlayerScreen({ g, id, go, act, update }: { g: GameState; id?: string; go: (s: Screen, id?: string) => void; act: PlayerActions; update: (fn: (d: GameState) => void) => void }) {
  const [loanOpen, setLoanOpen] = useState(false);
  const [incomingLoanOpen, setIncomingLoanOpen] = useState(false);
  const [loanShare, setLoanShare] = useState(100);
  const [note, setNote] = useState('');
  const p = id ? g.players[id] : undefined;
  const archived = id && g.experimentalIndependentRollover ? g.retiredPlayerArchive?.[id] : undefined;
  if (!p && archived) return <RetiredPlayerProfile g={g} p={archived} go={go} update={update} />;
  if (!p) return <div className="pg-empty">{tr("This player has left the game. ")}<button className="pg-link" onClick={() => go('squad')}>{tr("Back to squad")}</button></div>;
  const ours = p.loan?.from === g.userClubId; // out on loan from us
  const borrowed = !!p.loan && p.clubId === g.userClubId;
  const mine = p.clubId === g.userClubId;
  const youth = p.squad !== 'First team';
  const actions: JSX.Element[] = [];
  const comparing = compareIds().includes(p.id);
  if (mine) {
    if (youth) actions.push(<FD.Button key="p" size="sm" icon="youth" onClick={() => act.promote(p.id)}>{tr("Promote to first team")}</FD.Button>);
    else if (!borrowed) {
      actions.push(<FD.Button key="c" size="sm" variant="secondary" icon="contract" onClick={() => go('contract', p.id)}>{tr("Offer new contract")}</FD.Button>);
      actions.push(<FD.Button key="t" size="sm" variant={g.transferListed.includes(p.id) ? 'primary' : 'secondary'} icon="transfers" onClick={() => act.transferList(p.id)}>{g.transferListed.includes(p.id) ? tr("On transfer list") : tr("Transfer list")}</FD.Button>);
    }
    if (!borrowed) actions.push(<FD.Button key="lo" size="sm" variant="secondary" icon="transfers" onClick={() => { setNote(canLoanOut(g, p) ?? ''); setLoanOpen((v) => !v); }}>{tr("Loan out")}</FD.Button>);
  } else if (ours) {
    actions.push(<FD.Button key="r" size="sm" variant="secondary" icon="transfers" onClick={() => { let e: string | null = null; update((d) => { e = recall(d, p.id); }); setTimeout(() => setNote(e ?? ''), 0); }}>{tr("Recall from loan")}</FD.Button>);
  } else {
    const k = knowledgeOf(g, p);
    const scouting = g.scouting.includes(p.id);
    if (k < 100) actions.push(<FD.Button key="s" size="sm" variant="secondary" icon="scouting" disabled={scouting || g.scouting.length >= MAX_SCOUTING} onClick={() => act.scout(p.id)}>{scouting ? tr("Being scouted") : tr("Scout")}</FD.Button>);
    actions.push(<FD.Button key="l" size="sm" variant="secondary" icon="star" onClick={() => act.shortlist(p.id)}>{g.shortlist.includes(p.id) ? tr("Shortlisted") : tr("Shortlist")}</FD.Button>);
    if (g.clubs[p.clubId]) actions.push(<FD.Button key="vc" size="sm" variant="secondary" icon="home" onClick={() => go('club', p.clubId)}>{tr("View ")}{g.clubs[p.clubId].short}</FD.Button>);
    const bb = buyBackFor(g, p.id);
    if (bb) actions.push(<FD.Button key="bb" size="sm" icon="transfers" disabled={!windowOpen(g)} onClick={() => {
      if (!window.confirm(tr("Use the buy-back clause and re-sign {0} for {1}? His club can't refuse.", { 0: p.name, 1: FD.formatMoney(toCur(bb.fee, g.currency), g.currency) }))) return;
      const err = activateBuyBack(structuredClone(g), p.id);
      if (err) setNote(err); else update((d) => { activateBuyBack(d, p.id); });
    }}>Buy back ({FD.formatMoney(toCur(bb.fee, g.currency), g.currency)})</FD.Button>);
    if (!otherManagersPlayer(g, p.id)) actions.push(<FD.Button key="o" size="sm" icon="transfers" disabled={!windowOpen(g)} onClick={() => go('offer', p.id)}>{tr("Make offer")}</FD.Button>);
    if (!otherManagersPlayer(g, p.id)) actions.push(<FD.Button key="li" size="sm" variant="secondary" icon="transfers" onClick={() => {
      if (g.experimentalIndependentRollover) { setIncomingLoanOpen(v => !v); setNote(''); return; }
      const v = loanInVerdict(g, p);
      if (!v.ok) { setNote(v.reason); return; }
      if (window.confirm(tr("Take {0} on loan from {1} until the end of the season? You pay his wages.", { 0: p.name, 1: g.clubs[p.clubId].name }))) update((d) => { loanIn(d, p.id); });
    }}>{tr("Ask to loan")}</FD.Button>);
  }
  actions.push(<FD.Button key="cmp" size="sm" variant="ghost" onClick={() => { if (!comparing) toggleCompare(p.id); go('stats', 'compare'); }}>{comparing ? tr("In comparison · open") : tr("Compare")}</FD.Button>);
  const intl = p.intl;
  const adaptation = mine && g.experimentalIndependentRollover && p.adaptation?.country === g.clubs[p.clubId]?.country ? p.adaptation : undefined;
  const today = dateOf(g);
  const language = mine && g.experimentalIndependentRollover && p.communication ? workingLanguage(g.clubs[p.clubId]) : undefined;
  const proficiency = Math.round(communicationScore(p, language));
  const remaining = adaptation ? settlingDaysRemaining(p, today) : 0;
  const settled = adaptation ? Math.floor((1 - settlingLoad(p, today)) * 100) : 100;
  const mentor = adaptation?.support?.mentorId && g.players[adaptation.support.mentorId];
  const mentorOptions = remaining > 0 ? integrationMentorOptions(g,p) : [];
  const requested = adaptation?.requestedMentor?.clubId === p.clubId ? adaptation.requestedMentor.mentorId : undefined;
  const courseDays = language ? languageCourseDays(g,p,today) : 0;
  const meetingWait = adaptation ? integrationMeetingCooldown(p,today) : 0;
  return (
    <div className="pg-stack player-page" style={{ gap: 16 }}>
      <FD.PlayerProfile player={profileData(g, p, g.currency)} currency={g.currency} scale={youth ? youthScale() : leagueScale(g)} actions={actions} />
      {currentRetirementPlan(g, p) && <p className="pg-card loan-note">{tr("Retirement announced · final domestic season")}</p>}
      <PlayerHappiness g={g} p={p} />
      {adaptation && <section className="pg-card">
        <h2 className="pg-h">{tr("International adaptation")}</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <strong>{remaining ? tr("Settling in") : tr("Settled")}</strong>
          <span>{settled}%</span>
        </div>
        <progress value={settled} max={100} aria-label={tr("International adaptation")} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        {remaining > 0 && <p className="hm-note">{tr("Estimated days remaining: {0}", { 0: remaining })}</p>}
        {remaining > 0 && mentor && mentor.clubId === p.clubId && adaptation.support?.clubId === p.clubId && <p className="hm-note">{tr("Mentor:")} <button className="pg-link" onClick={() => go('player', mentor.id)}>{pName(mentor)}</button></p>}
        {remaining > 0 && !youth && <div>
          <FD.Button size="sm" variant="secondary" disabled={meetingWait > 0} onClick={() => update(d => { holdIntegrationMeeting(d,p.id); })}>{tr("Hold settling-in meeting")}</FD.Button>
          <p className="hm-note">{meetingWait ? tr("Next settling-in meeting in {0} days", { 0: meetingWait }) : tr("A supportive meeting helps the player settle and builds manager trust.")}</p>
        </div>}
        {remaining > 0 && !youth && <div className="sp-field">
          <label className="fd-label" htmlFor="integration-mentor">{tr("Integration mentor")}</label>
          <select id="integration-mentor" className="fd-input" value={requested && mentorOptions.some(q => q.id === requested) ? requested : ''} onChange={e => { const id = e.target.value; update(d => { setIntegrationMentor(d,p.id,id || undefined); }); }}>
            <option value="">{tr("Automatic mentor selection")}</option>
            {mentorOptions.map(q => <option key={q.id} value={q.id}>{pName(q)}</option>)}
          </select>
          {requested && !mentorOptions.some(q => q.id === requested) && <FD.Button size="sm" variant="secondary" onClick={() => update(d => { setIntegrationMentor(d,p.id); })}>{tr("Clear mentor request")}</FD.Button>}
        </div>}
      </section>}
      {language && p.communication?.scores[language] !== undefined && <section className="pg-card">
        <h2 className="pg-h">{tr("Club communication")}</h2>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
          <strong>{{ en: tr("English language"), es: tr("Spanish language"), pt: tr("Portuguese language"), fr: tr("French language"), de: tr("German language"), it: tr("Italian language"), nl: tr("Dutch language"), tr: tr("Turkish language"), ar: tr("Arabic language") }[language]}</strong>
          <span>{proficiency}%</span>
        </div>
        <progress value={proficiency} max={100} aria-label={tr("Club communication")} style={{ width: '100%', accentColor: 'var(--accent)' }} />
        <p className="hm-note">{tr("Simulated working-language proficiency improves through daily club activity.")}</p>
        {courseDays > 0 ? <div>
          <p className="hm-note">{tr("Language course: {0} days remaining", { 0: courseDays })}</p>
          <FD.Button size="sm" variant="secondary" onClick={() => update(d => { stopLanguageCourse(d,p.id); })}>{tr("Stop language course")}</FD.Button>
        </div> : communicationScore(p,language) < 100 && <div>
          <p className="hm-note">{tr("A 30-day language course accelerates learning. Up to three players can attend at a time.")}</p>
          <FD.Button size="sm" variant="secondary" disabled={!canStartLanguageCourse(g,p)} onClick={() => update(d => { startLanguageCourse(d,p.id); })}>{tr("Start language course")}</FD.Button>
        </div>}
      </section>}
      <CareerMilestones g={g} p={p} />
      <PlayerClubLegacy g={g} rows={[...(p.independentCareer ?? []),...Object.values(p.independentStats ?? {})]} />
      <PlayerOverview player={p} showAttributes={mine || ours || knowledgeOf(g, p) >= 100} />
      {!mine&&!ours&&<ScoutEvaluation g={g} p={p}/>}
      {p.loan && (
        <p className="pg-card loan-note">{ours ? tr("On loan at {0} until the summer · {1} apps, {2} goals this season", { 0: g.clubs[p.clubId].name, 1: p.current.apps, 2: p.current.goals }) : tr("On loan from {0} until the summer", { 0: g.clubs[p.loan.from]?.name ?? 'another club' })}{loanClauseText(g, p.loan) ? ` · ${loanClauseText(g, p.loan)}` : ''}</p>
      )}
      {p.loan && g.experimentalIndependentRollover && (mine || ours) && <p className="pg-card loan-note">{tr("Borrowing club wage contribution: {0}%.", {0:loanBorrowerShare(p)})} · {tr("Parent club wage contribution: {0}%.", {0:100-loanBorrowerShare(p)})}</p>}
      {incomingLoanOpen && !mine && !ours && !p.loan && g.experimentalIndependentRollover && <section className="pg-card">
        <h2 className="pg-h">{tr("Loan wage contribution")}</h2>
        <label className="sp-field">
          <span className="fd-label">{tr("Borrowing club pays")}</span>
          <select className="fd-input" value={loanShare} onChange={e=>setLoanShare(Number(e.target.value))}>
            {LOAN_WAGE_SHARES.map(n=><option key={n} value={n}>{n}%</option>)}
          </select>
        </label>
        <p className="hm-note"><FD.Money amount={toCur(borrowerWage(p.wage,loanShare),g.currency)} currency={g.currency}/> {tr("per week")}</p>
        <FD.Button size="sm" onClick={() => {
          const v=loanInVerdict(g,p,loanShare);
          if (!v.ok) {setNote(tr(v.reason)); return;}
          update(d=>{const err=loanIn(d,p.id,loanShare);setTimeout(()=>{setNote(err ? tr(err) : '');if(!err)setIncomingLoanOpen(false);},0);});
        }}>{tr("Ask to loan")}</FD.Button>
      </section>}
      {otherManagersPlayer(g, p.id) ? <ManagerDealCard g={g} p={p} update={update} /> : null}
      <GoalLine g={g} p={p} />
      {g.clubs[p.clubId] || p.clubId === 'free' ? <AgentLine g={g} p={p} /> : null}
      {(p.releaseClause || p.preContract || (mine && wantsOut(g, p))) && (
        <p className="pg-card loan-note">
          {p.releaseClause ? tr("Release clause: {0}{1}. ", { 0: FD.formatMoney(toCur(p.releaseClause, g.currency), g.currency), 1: mine ? tr(" (any club paying it in full can take him)") : tr(" (pay it in full, up front, and his club cannot refuse)") }) : ''}
          {p.preContract ? tr("Has agreed to join {0} on a free in the summer. ", { 0: g.clubs[p.preContract]?.name }) : ''}
          {!p.preContract && mine && wantsOut(g, p) ? tr("In the last year of his contract and wants to move on: he won't renew.") : ''}
        </p>
      )}
      {note && <p className="fd-warn" role="status">{note}</p>}
      {clauseLines(g, p.id).length ? <p className="pg-card loan-note">{clauseLines(g, p.id).join(' ')}</p> : null}
      {loanOpen && mine && !borrowed && !canLoanOut(g, p) && (() => {
        const dest = loanDestinations(g, p);
        return (
          <section className="pg-card">
            <h2 className="pg-h">{tr("Clubs that would take ")}{pName(p)}{tr(" on loan")}</h2>
            {g.experimentalIndependentRollover && <label className="sp-field"><span className="fd-label">{tr("Borrowing club pays")}</span><select className="fd-input" value={loanShare} onChange={e=>setLoanShare(Number(e.target.value))}>{LOAN_WAGE_SHARES.map(n=><option key={n} value={n}>{n}%</option>)}</select></label>}
            {dest.length ? (
              <table className="fd-mini"><tbody>
                {dest.map((d) => (
                  <tr key={d.clubId}>
                    <td><span className="club-cell"><img className="club-badge" src={badgeUrl(g.clubs[d.clubId])} alt="" /><strong>{g.clubs[d.clubId].name}</strong></span></td>
                    <td className="fd-muted">{g.world.leagues.find((l) => l.id === g.clubs[d.clubId].league)?.name}</td>
                    <td className="fd-muted">{d.role}</td>
                    <td style={{ textAlign: 'right' }}><FD.Button size="sm" onClick={() => { update((s) => { const err=loanOut(s,p.id,d.clubId,g.experimentalIndependentRollover ? loanShare : 100); setTimeout(()=>{setNote(err ? tr(err) : '');if(!err)setLoanOpen(false);},0); }); }}>{tr("Send on loan")}</FD.Button></td>
                  </tr>
                ))}
              </tbody></table>
            ) : <p className="hm-note">{tr("No club would play him regularly. Loans suit players who'd start at a smaller club.")}</p>}
          </section>
        );
      })()}
      {mine && !ours ? <PlayerTalk g={g} p={p} update={update} /> : null}
      {mine ? <DevelopmentChart p={p} /> : null}
      <section className="pg-card intl-line">
        <h2 className="pg-h" style={{ margin: 0 }}>{tr("Personality")}</h2>
        {mine || ours || knowledgeOf(g, p) >= 50 ? (
          traitsOf(p).length ? traitsOf(p).map((t) => <span key={t} className={'trait ' + (TRAIT_TEXT[t].good ? 'trait--good' : 'trait--bad')} title={TRAIT_TEXT[t].effect}>{TRAIT_TEXT[t].label}<em>{TRAIT_TEXT[t].effect}</em></span>)
            : <span className="fd-muted">{tr("An even temperament: nothing stands out.")}</span>
        ) : <span className="fd-muted">{tr("Scout him to learn his character.")}</span>}
      </section>
      {p.awards?.length ? (
        <section className="pg-card intl-line">
          <h2 className="pg-h" style={{ margin: 0 }}>{tr("Awards")}</h2>
          {p.awards.slice(0, 12).map((x, i) => <span key={i} className={'aw-chip' + (/^Golden/.test(x) ? ' aw-chip--gold' : '')}>{x}</span>)}
          {p.awards.length > 12 ? <span className="fd-muted">and {p.awards.length - 12} more</span> : null}
        </section>
      ) : null}
      <section className="pg-card intl-line">
        <h2 className="pg-h" style={{ margin: 0 }}>{tr("International · ")}{nationName(p.nationality)}</h2>
        <span>{intl?.caps ? tr("{0} cap{1}, {2} goal{3} at tournaments", { 0: intl.caps, 1: intl.caps === 1 ? '' : 's', 2: intl.goals, 3: intl.goals === 1 ? '' : 's' }) : tr("No tournament appearances yet")}</span>
        {intl?.titles.length ? <span className="intl-won">{tr("Won: ")}{intl.titles.join(', ')}</span> : null}
      </section>
    </div>
  );
}
