/* Personal goals: one line on a player's profile, and the list on Squad. */
import { GOAL_LABEL, goalOf, goalsNow, goalStatus, progress, share, type PlayerGoal } from '../engine/goals';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';
import type { Screen } from './shared';

const what = (g: PlayerGoal) => tr(GOAL_LABEL[g.kind], { 0: g.target });
const STATUS: Record<string, string> = { met: '✓ Met', on: 'On the way', behind: '▲ Behind' };
const done = (p: Player | undefined, g: PlayerGoal) => (g.kind === 'rating' ? (p?.current.apps ? progress(p, g).toFixed(2) : '—') : String(progress(p, g)));

function Row({ s, g, p }: { s: GameState; g: PlayerGoal; p?: Player }) {
  const st = goalStatus(s, p, g);
  return (
    <>
      <span>{tr('Season goal: {0}', { 0: what(g) })} · <strong>{done(p, g)}</strong> {tr('so far')}</span>
      <span className="fd-meter fd-meter--wide" role="img" aria-label={tr('{0}% of the way', { 0: Math.round(share(p, g) * 100) })}><span className={`fd-meter__bar fd-meter__bar--${st === 'behind' ? 'medium' : 'low'}`} style={{ width: `${Math.round(share(p, g) * 100)}%` }} /></span>
      <span className={st === 'met' ? 'fd-ok' : st === 'behind' ? 'fd-warn' : 'fd-muted'}>{tr(STATUS[st])}</span>
    </>
  );
}

/** The player profile: his goal for this season, if he set one. */
export function GoalLine({ g, p }: { g: GameState; p: Player }) {
  const goal = goalOf(g, p.id);
  if (!goal || p.clubId !== g.userClubId) return null;
  return <section className="pg-card gl" aria-label={tr("Season goal")}><Row s={g} g={goal} p={p} /></section>;
}

/** Squad: every goal this season. */
export function GoalsCard({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const list = goalsNow(g);
  if (!list.length) return null;
  return (
    <section className="pg-card" aria-labelledby="goals-h">
      <h2 className="pg-h" id="goals-h">{tr("Players' goals this season")}</h2>
      <ul className="gl-list">
        {list.map((x) => { const p = g.players[x.playerId]; return (
          <li key={x.playerId} className="gl"><button type="button" className="pg-link" onClick={() => go('player', x.playerId)}>{p?.name ?? '—'}</button><Row s={g} g={x} p={p} /></li>
        ); })}
      </ul>
    </section>
  );
}
