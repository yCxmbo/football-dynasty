import { pendingCollectiveComplaint, respondToCollectiveComplaint, type ComplaintResponse } from '../engine/collective-complaints';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';
import type { Screen } from './shared';

const OPTIONS: { id: ComplaintResponse; label: string; description: string }[] = [
  { id: 'listen', label: 'Listen to concerns', description: 'Acknowledge the concerns without making new promises.' },
  { id: 'explain', label: 'Explain your decisions', description: 'Professional players may appreciate the explanation; others may feel dismissed.' },
  { id: 'captain', label: 'Ask the captain to intervene', description: 'A trusted captain can rebuild confidence through existing friendships.' },
];

export default function CollectiveComplaint({ g, go, update }: { g: GameState; go: (screen: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const complaint = pendingCollectiveComplaint(g);
  const last = g.lastComplaintResponse?.clubId === g.userClubId ? g.lastComplaintResponse : undefined;
  if (!complaint && !last) return null;
  return <section className="pg-card talk" aria-labelledby="collective-complaint-heading">
    <h2 className="pg-h" id="collective-complaint-heading">{tr('Collective player complaint')}</h2>
    {complaint ? <>
      <p className="hm-note">{tr('{0} opposed players have requested a meeting.', { 0: complaint.members.length })}</p>
      <p>{tr('Player representative')}: <button type="button" className="pg-link club-name" onClick={() => go('player',complaint.representative.id)}>{complaint.representative.name}</button></p>
      <div className="talk__opts">
        {OPTIONS.map(option => {
          const blocked = option.id === 'captain' && !complaint.captain;
          return <button type="button" key={option.id} className="talk__opt" disabled={blocked}
            onClick={() => update(d => { respondToCollectiveComplaint(d, complaint.alertDate, option.id); })}>
            <strong>{tr(option.label)}</strong>
            <span>{tr(blocked ? 'Requires a captain who supports the manager.' : option.description)}</span>
          </button>;
        })}
      </div>
    </> : null}
    {last ? <p className="hm-note" role="status">{tr('Last response: {0}. Trust improved for {1}, worsened for {2}. Average group trust: {3}/100 to {4}/100.', {
      0: tr(OPTIONS.find(option => option.id === last.response)?.label ?? 'Listen to concerns'),
      1: last.improved, 2: last.worsened, 3: last.before.toFixed(1), 4: last.after.toFixed(1),
    })}</p> : null}
  </section>;
}
