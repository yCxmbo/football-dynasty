import { bonusPerGame } from '../engine/bonuses';
import { pName } from '../engine/namesakes';
import { compareIds, toggleCompare } from './compareStore';
import { buyBackFor, clauseLines } from '../engine/deals';
import { PlayerTalk } from './Talks';
import DevelopmentChart from './DevelopmentChart';
import { useState } from 'react';
import { FD } from '../ds';
import { wantsOut } from '../engine/contracts';
import { TRAIT_TEXT, traitsOf } from '../engine/traits';
import { toCur } from '../store';
import { canLoanOut, loanDestinations, loanIn, loanInShare, loanInVerdict, loanOut, recall } from '../engine/loans';
import { LOAN_SHARES } from '../engine/loanwages';
import { badgeUrl } from './badge';
import { leagueScale, youthScale } from '../engine/game';
import { MAX_SCOUTING, activateBuyBack, knowledgeOf, windowOpen } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { loanClauseText, profileData, type Screen } from './shared';
import { nationName } from '../engine/nations';
import { tr } from '../i18n';
import { AgentLine } from './Agents';
import { GoalLine } from './Goals';
import { ManagerDealCard } from './ManagerDeals';
import { otherManagersPlayer } from '../engine/managerdeals';

export interface PlayerActions { promote: (id: string) => void; scout: (id: string) => void; shortlist: (id: string) => void; transferList: (id: string) => void }

export default function PlayerScreen({ g, id, go, act, update }: { g: GameState; id?: string; go: (s: Screen, id?: string) => void; act: PlayerActions; update: (fn: (d: GameState) => void) => void }) {
  const [loanOpen, setLoanOpen] = useState(false);
  const [loanShare, setLoanShare] = useState(1);
  const [note, setNote] = useState('');
  const p = id ? g.players[id] : undefined;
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
      const v = loanInVerdict(g, p);
      if (!v.ok) { setNote(v.reason); return; }
      const share = loanInShare(g, p);
      const ask = share < 1 ? tr("Take {0} on loan from {1} until the end of the season? You pay {2}% of his wages and they pay the rest.", { 0: p.name, 1: g.clubs[p.clubId].name, 2: Math.round(share * 100) }) : tr("Take {0} on loan from {1} until the end of the season? You pay his wages.", { 0: p.name, 1: g.clubs[p.clubId].name });
      if (window.confirm(ask)) update((d) => { loanIn(d, p.id); });
    }}>{tr("Ask to loan")}</FD.Button>);
  }
  actions.push(<FD.Button key="cmp" size="sm" variant="ghost" onClick={() => { if (!comparing) toggleCompare(p.id); go('stats', 'compare'); }}>{comparing ? tr("In comparison · open") : tr("Compare")}</FD.Button>);
  const intl = p.intl;
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <FD.PlayerProfile player={profileData(g, p, g.currency)} currency={g.currency} scale={youth ? youthScale() : leagueScale(g)} actions={actions} />
      {p.loan && (
        <p className="pg-card loan-note">{ours ? tr("On loan at {0} until the summer · {1} apps, {2} goals this season", { 0: g.clubs[p.clubId].name, 1: p.current.apps, 2: p.current.goals }) : tr("On loan from {0} until the summer", { 0: g.clubs[p.loan.from]?.name ?? 'another club' })}{loanClauseText(g, p.loan) ? ` · ${loanClauseText(g, p.loan)}` : ''}{p.loan.wageShare ? ` · ${tr("{0} pay {1}% of his wages, {2} the rest", { 0: g.clubs[p.clubId].name, 1: Math.round(p.loan.wageShare * 100), 2: g.clubs[p.loan.from]?.name ?? '' })}` : ''}</p>
      )}
      {otherManagersPlayer(g, p.id) ? <ManagerDealCard g={g} p={p} update={update} /> : null}
      <GoalLine g={g} p={p} />
      {g.clubs[p.clubId] || p.clubId === 'free' ? <AgentLine g={g} p={p} /> : null}
      {(p.releaseClause || p.bonus || p.preContract || (mine && wantsOut(g, p))) && (
        <p className="pg-card loan-note">
          {p.bonus ? tr("Bonus: {0} a year on top of his wage, {1} for each game he plays. ", { 0: FD.formatMoney(toCur(p.bonus, g.currency), g.currency), 1: FD.formatMoney(toCur(bonusPerGame(p), g.currency), g.currency) }) : ''}
          {p.releaseClause ? tr("Release clause: {0}{1}. ", { 0: FD.formatMoney(toCur(p.releaseClause, g.currency), g.currency), 1: mine ? tr(" (any club paying it in full can take him)") : tr(" (pay it in full, up front, and his club cannot refuse)") }) : ''}
          {p.preContract ? tr("Has agreed to join {0} on a free in the summer. ", { 0: g.clubs[p.preContract]?.name }) : ''}
          {!p.preContract && mine && wantsOut(g, p) ? tr("In the last year of his contract and wants to move on: he won't renew.") : ''}
        </p>
      )}
      {note && <p className="fd-warn" role="status">{note}</p>}
      {clauseLines(g, p.id).length ? <p className="pg-card loan-note">{clauseLines(g, p.id).join(' ')}</p> : null}
      {loanOpen && mine && !borrowed && !canLoanOut(g, p) && (() => {
        const dest = loanDestinations(g, p, loanShare);
        return (
          <section className="pg-card">
            <h2 className="pg-h">{tr("Clubs that would take ")}{pName(p)}{tr(" on loan")}</h2>
            <label className="hm-note">{tr("They pay ")}<select value={loanShare} onChange={(e) => setLoanShare(Number(e.target.value))}>{LOAN_SHARES.map((v) => <option key={v} value={v}>{tr("{0}% of his wages", { 0: Math.round(v * 100) })}</option>)}</select>{tr(" (we pay the rest; paying part of it opens clubs that couldn't afford all of it)")}</label>
            {dest.length ? (
              <table className="fd-mini"><tbody>
                {dest.map((d) => (
                  <tr key={d.clubId}>
                    <td><span className="club-cell"><img className="club-badge" src={badgeUrl(g.clubs[d.clubId])} alt="" /><strong>{g.clubs[d.clubId].name}</strong></span></td>
                    <td className="fd-muted">{g.world.leagues.find((l) => l.id === g.clubs[d.clubId].league)?.name}</td>
                    <td className="fd-muted">{d.role}</td>
                    <td style={{ textAlign: 'right' }}><FD.Button size="sm" onClick={() => { update((s) => { loanOut(s, p.id, d.clubId, loanShare); }); setLoanOpen(false); }}>{tr("Send on loan")}</FD.Button></td>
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
