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

export default function PlayerHappiness({ g, p }: { g: GameState; p: Player }) {
  if (!g.experimentalIndependentRollover || p.clubId !== g.userClubId || p.squad !== 'First team') return null;
  return <section className="pg-card"><h2 className="pg-h">{tr('Player happiness')}</h2><HappinessStatus g={g} p={p} />
    <p className="hm-note">{tr('Higher dissatisfaction means greater concern. Higher manager trust means a stronger relationship. Playing time, morale and promises influence these values.')}</p>
    {g.inbox.some(m => m.choice?.kind === 'request' && m.choice.question === 'leave' && m.choice.playerId === p.id && m.choice.answered === undefined) ? <p className="fd-warn">{tr('Transfer request awaiting your response in the inbox.')}</p> : null}
  </section>;
}
