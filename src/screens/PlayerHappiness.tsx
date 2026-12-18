import { currentTransferInterest } from '../engine/transfer-interest';
import { currentContractRequest } from '../engine/contract-requests';
import type { CareerAmbitionKind, AmbitionStatus } from '../engine/career-ambitions';
import { dissatisfactionStage } from '../engine/daily-morale';
import { playerTrust } from '../engine/player-trust';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';

export function HappinessStatus({ g, p }: { g: GameState; p: Player }) {
  if (!g.experimentalIndependentRollover || p.clubId !== g.userClubId || p.squad !== 'First team') return null;
  const score = p.dailyDissatisfaction?.score;
  const trust = playerTrust(g, p.id);
  const stage = score === undefined ? undefined : dissatisfactionStage(score);
  const labels = { satisfied: 'Satisfied', concerned: 'Concerned', unhappy: 'Unhappy', complaint: 'Serious concerns', 'transfer-request-risk': 'Transfer risk' };
  return <div>
    <strong className={score !== undefined && score >= 50 ? 'pred-down' : 'fd-muted'}>{stage ? tr(labels[stage]) : tr('Not assessed yet')}</strong>
    <div className="fd-muted">{tr('Dissatisfaction')}: {score === undefined ? '—' : Math.floor(score) + '/100'} · {tr('Manager trust')}: {Math.round(trust)}/100</div>
  </div>;
}

const AMBITION: Record<CareerAmbitionKind, string> = {
  'playing-time': 'Regular competitive football', 'higher-level': 'Play at a higher level',
  'contract-security': 'Secure a longer contract', 'winning-form': 'Consistent positive results',
  'league-title': 'Win the domestic league title', 'continental-qualification': 'Qualify for continental football',
};
const STATUS: Record<AmbitionStatus, string> = { pending: 'Not assessed yet', 'on-track': 'On track', unmet: 'Unmet ambition' };

export default function PlayerHappiness({ g, p }: { g: GameState; p: Player }) {
  if (!g.experimentalIndependentRollover || p.clubId !== g.userClubId || p.squad !== 'First team') return null;
  const request = currentContractRequest(g,p);
  const interest = currentTransferInterest(g,p);
  const ambition = p.careerAmbition?.clubId === p.clubId ? p.careerAmbition : undefined;
  return <section className="pg-card"><h2 className="pg-h">{tr('Player happiness')}</h2><HappinessStatus g={g} p={p} />
    <p className="hm-note">{tr('Higher dissatisfaction means greater concern. Higher manager trust means a stronger relationship. Playing time, morale and promises influence these values.')}</p>
    <h3 className="pg-h" style={{ marginTop: 12 }}>{tr('Career ambition')}</h3>
    {ambition ? <div>
      <strong>{tr(AMBITION[ambition.kind])}</strong> · <span className={ambition.status === 'unmet' ? 'pred-down' : ambition.status === 'on-track' ? 'pred-up' : 'fd-muted'}>{tr(ambition.seasonGoal
        ? ambition.status === 'on-track' ? 'Ambition achieved'
          : ambition.status === 'pending' ? ambition.seasonGoal.settledOn ? 'Season outcome unavailable' : 'Awaiting official season outcome'
          : STATUS.unmet
        : STATUS[ambition.status])}</span>
      <p className="hm-note">{ambition.kind === 'playing-time' ? tr('Aim: {0}% of available competitive minutes.', { 0: Math.round(ambition.target*100) })
        : ambition.kind === 'higher-level' ? tr('Aim: club reputation of {0}/100 or higher.', { 0: ambition.target })
        : ambition.kind === 'contract-security' ? tr('Aim: contract through at least the {0} season.', { 0: ambition.target })
        : ambition.seasonGoal ? tr('Aim: official results from the {0} season.', {0:ambition.target})
        : tr('Aim: sustained positive competitive results.')}</p>
      <p className="hm-note">{ambition.seasonGoal ? tr('Season ambitions remain pending until official results or qualification are confirmed.') : tr('Ambitions are reviewed every 28 game days. Unmet ambitions gradually influence dissatisfaction.')}</p>
    </div> : <p className="hm-note">{tr('Career ambition will be assessed during daily simulation.')}</p>}
    {interest ? <p className="fd-warn">{tr(interest.rejectedOn ? 'Disappointed by rejected offer from {0}' : 'Interested in a move to {0}', {0:g.clubs[interest.buyerId].name})}</p> : null}
    {request?.status === 'pending' ? <p className="fd-warn">{tr("Pending contract request")}: {tr(request.kind === 'security' ? 'Longer contract' : 'Higher wage')} · {tr("Deadline: {0}", {0:request.dueOn})}</p> : null}
    {g.inbox.some(m => m.choice?.kind === 'request' && m.choice.question === 'leave' && m.choice.playerId === p.id && m.choice.answered === undefined) ? <p className="fd-warn">{tr('Transfer request awaiting your response in the inbox.')}</p> : null}
  </section>;
}
