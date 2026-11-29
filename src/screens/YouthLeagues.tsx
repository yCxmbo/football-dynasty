import { useState } from 'react';
import { youthTable, type YouthLevel } from '../engine/youthleague';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { tr } from '../i18n';

/** One youth league's table. */
export function YouthLeagueTable({ g, level, go }: { g: GameState; level: YouthLevel; go: (s: Screen, id?: string) => void }) {
  const y = g.youthLeagues;
  if (!y) return <p className="hm-note">{tr("The youth leagues start after the first league weekend.")}</p>;
  const rows = youthTable(y, level), lg = y.leagues[level];
  return (
    <div className="cr-wrap">
      <table className="fd-mini yl-table">
        <caption className="sr-only">{level}{tr(" League table")}</caption>
        <thead><tr><th className="fd-num">#</th><th>{tr("Club")}</th><th className="fd-num">P</th><th className="fd-num">W</th><th className="fd-num">D</th><th className="fd-num">L</th><th className="fd-num yl-opt">{tr("GF")}</th><th className="fd-num yl-opt">{tr("GA")}</th><th className="fd-num">{tr("GD")}</th><th className="fd-num">{tr("Pts")}</th></tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={r.clubId} className={r.clubId === g.userClubId ? 'fd-gold' : undefined}>
            <td className="fd-num fd-muted">{i + 1}</td>
            <td><button type="button" className="pg-link club-name" style={{ textDecoration: 'none' }} onClick={() => go('club', r.clubId)}>{g.clubs[r.clubId]?.name}</button></td>
            <td className="fd-num">{r.p}</td><td className="fd-num">{r.w}</td><td className="fd-num">{r.d}</td><td className="fd-num">{r.l}</td>
            <td className="fd-num yl-opt">{r.gf}</td><td className="fd-num yl-opt">{r.ga}</td><td className="fd-num">{r.gf - r.ga > 0 ? '+' : ''}{r.gf - r.ga}</td>
            <td className="fd-num"><strong>{r.pts}</strong></td>
          </tr>
        ))}</tbody>
      </table>
      <p className="hm-note" style={{ marginTop: 8 }}>{tr("Round ")}{lg.played} of {lg.rounds.length}{tr(". One round after each league weekend, among the clubs in your league.")}</p>
    </div>
  );
}

/** The Academy's view: both youth leagues, your recent results and your top scorers. */
export default function YouthLeagues({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const [level, setLevel] = useState<YouthLevel>('U21');
  const y = g.youthLeagues;
  const name = (id: string) => g.clubs[id]?.name ?? id;
  const ours = y ? y.leagues[level].results.filter((r) => r.home === g.userClubId || r.away === g.userClubId).slice(-5).reverse() : [];
  const scorers = y ? Object.entries(y.stats).filter(([id, st]) => g.players[id]?.clubId === g.userClubId && g.players[id].squad === level && st.apps).sort((a, b) => b[1].goals - a[1].goals || b[1].apps - a[1].apps).slice(0, 5) : [];
  return (
    <section className="pg-card" aria-labelledby="yl-h">
      <div className="pg-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <h2 className="pg-h" id="yl-h" style={{ margin: 0 }}>{tr("Youth leagues")}</h2>
        <div className="fd-seg" role="tablist" aria-label={tr("Youth league")}>
          {(['U21', 'U18'] as const).map((l) => <button key={l} type="button" role="tab" aria-selected={level === l} className={'fd-seg__opt' + (level === l ? ' is-on' : '')} onClick={() => setLevel(l)}>{l}{tr(" League")}</button>)}
        </div>
      </div>
      <div className="yl-grid">
        <YouthLeagueTable g={g} level={level} go={go} />
        <div className="pg-stack" style={{ gap: 12 }}>
          <div>
            <h3 className="fd-label">{tr("Our recent results")}</h3>
            {ours.length ? <ul className="yl-list">{ours.map((r) => {
              const home = r.home === g.userClubId, us = home ? r.hg : r.ag, them = home ? r.ag : r.hg;
              const res = us > them ? 'W' : us < them ? 'L' : 'D';
              return <li key={`${r.round}-${r.home}`}><span className={`yl-res yl-res--${res}`}>{res}</span> {us}-{them} {home ? 'v' : 'at'} {name(home ? r.away : r.home)}</li>;
            })}</ul> : <p className="hm-note">{tr("No games yet.")}</p>}
          </div>
          <div>
            <h3 className="fd-label">{tr("Our ")}{level}{tr(" players: games and goals")}</h3>
            {scorers.length ? <ul className="yl-list">{scorers.map(([id, st]) => <li key={id}><button type="button" className="pg-link" style={{ textDecoration: 'none' }} onClick={() => go('player', id)}>{g.players[id].name}</button> <span className="fd-muted">{st.apps} {st.apps === 1 ? 'game' : 'games'}, {st.goals} {st.goals === 1 ? 'goal' : 'goals'}</span></li>)}</ul> : <p className="hm-note">{tr("Nobody has played yet.")}</p>}
          </div>
          <p className="hm-note">{tr("Games help youngsters develop; a youngster who doesn't play at all by mid-season develops a little more slowly.")}</p>
        </div>
      </div>
    </section>
  );
}
