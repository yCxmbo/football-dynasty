import { FD } from '../ds';
import { compInfo } from '../engine/competitions';
import { derbyName } from '../engine/rivalries';
import { badgeUrl } from './badge';
import { formatDate } from '../engine/fixtures';
import type { GameState } from '../engine/types';
import { seasonLabel } from '../engine/types';
import type { Screen } from './shared';
import { tr } from '../i18n';
import { RivalTag } from './Rivals';

export default function Fixtures({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const mine = g.fixtures.filter((f) => f.homeId === g.userClubId || f.awayId === g.userClubId).sort((a, b) => a.matchday - b.matchday);
  const next = mine.find((f) => !f.result);
  return (
    <div>
      <div className="pg-head"><div><h1 className="pg-title">{tr("Fixtures")}</h1><p className="pg-sub">{seasonLabel(g.year)}{tr(" · all competitions · cup ties appear once they're drawn · click a result for the match report")}</p></div></div>
      <div className="fd-table-wrap">
        <table className="fd-table fx-table">
          <thead><tr>{['Date', 'Competition', 'Round', 'Opponent', 'Venue', 'Result'].map((c) => <th key={c} scope="col"><span className="fd-th">{tr(c)}</span></th>)}</tr></thead>
          <tbody>
            {mine.map((f) => {
              const home = f.homeId === g.userClubId;
              const opp = g.clubs[home ? f.awayId : f.homeId];
              const r = f.result;
              const us = r ? (home ? r.score[0] : r.score[1]) : 0, them = r ? (home ? r.score[1] : r.score[0]) : 0;
              const wdl = r?.winnerId && us === them ? (r.winnerId === g.userClubId ? 'W' : 'L') : us > them ? 'W' : us < them ? 'L' : 'D';
              const pens = r?.pens ? ` (${home ? r.pens[0] : r.pens[1]}–${home ? r.pens[1] : r.pens[0]} pens)` : '';
              return (
                <tr key={f.id} className={(f === next ? 'fx-next ' : '') + (r ? 'fx-click' : '')} onClick={r ? () => go('match', f.id) : undefined}>
                  <td>{formatDate(f.date)}</td>
                  <td><span className={compInfo(g, f.comp).kind === 'league' ? '' : 'fd-gold'}>{compInfo(g, f.comp).name}</span>{derbyName(g, f.homeId, f.awayId) ? <span className="derby-tag">{derbyName(g, f.homeId, f.awayId)}</span> : null}<RivalTag g={g} clubId={opp.id} /></td>
                  <td className="fd-muted">{f.round}</td>
                  <td><span className="club-cell"><img className="club-badge" src={badgeUrl(opp)} alt="" /><button type="button" className="pg-link club-name" onClick={(e) => { e.stopPropagation(); go('club', opp.id); }}><strong>{opp.name}</strong></button>{opp.country !== g.clubs[g.userClubId].country ? <span className="fd-muted"> · {g.world.countries.find((c) => c.id === opp.country)?.name}</span> : null}</span></td>
                  <td className="fd-muted">{f.neutral ? tr("Neutral") : home ? tr("Home") : tr("Away")}</td>
                  <td>{r ? <span className="fx-res"><span className={`fx-badge fx-badge--${wdl}`} aria-label={wdl === 'W' ? tr("Win") : wdl === 'L' ? tr("Defeat") : tr("Draw")}>{wdl}</span>{us}–{them}<span className="fd-muted" style={{ fontWeight: 400, fontFamily: 'var(--font-sans)', fontSize: 12 }}>{pens}{f.gate ? ` · ${tr('{0} crowd', { 0: f.gate.crowd.toLocaleString() })}` : ''}</span></span>
                    : f === next ? <FD.Button size="sm" variant="ghost" onClick={() => go('home')}>{tr("Next match")}</FD.Button> : <span className="fd-muted">–</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
