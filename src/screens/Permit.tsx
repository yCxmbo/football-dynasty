import { PASS_MARK, escPlaces, escUsed, permitVerdict } from '../engine/workpermit';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';

/** Work permit for signing him (English clubs, real world): his points and whether an ESC place is needed. */
export function PermitLine({ g, p }: { g: GameState; p: Player }) {
  const v = permitVerdict(g, p, g.userClubId);
  if (!v.needed || !v.points) return null;
  const pt = v.points;
  const parts = tr('international {0}, club minutes {1}, league {2}, continental {3}', { 0: pt.intl, 1: pt.club, 2: pt.league, 3: pt.continental });
  const left = escPlaces(g, g.userClubId) - escUsed(g, g.userClubId);
  return (
    <p className={`hm-note ${v.ok && !v.esc ? '' : 'pred-down'}`}>
      <strong>{tr('Work permit')}: </strong>
      {pt.auto ? tr('passes automatically as a regular international') : tr('{0} of {1} points', { 0: pt.total, 1: PASS_MARK })}
      {pt.auto ? null : <span className="fd-muted"> ({parts})</span>}
      {v.ok && !v.esc ? null : v.esc ? <> · {tr('needs one of your ESC places ({0} left this season)', { 0: left })}</> : <> · {tr('no ESC places left this season: he can\'t be signed')}</>}
    </p>
  );
}
