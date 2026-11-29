import { agencies, agentOf, relationship, relationWord, STYLE_LABEL } from '../engine/agents';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';

/** Player profile: who represents him and how you get on. */
export function AgentLine({ g, p }: { g: GameState; p: Player }) {
  const a = agentOf(g, p), r = relationship(g, a.id);
  return (
    <p className="pg-card loan-note">
      {tr('Agent: {0}', { 0: a.name })} · {tr(STYLE_LABEL[a.style])} · {tr('relationship')}: <strong className={r >= 60 ? 'pred-up' : r < 40 ? 'pred-down' : undefined}>{tr(relationWord(r))}</strong>
    </p>
  );
}

/** Transfers: the agencies you deal with most (your players' and the ones you know best). */
export function AgentsCard({ g }: { g: GameState }) {
  const mine = Object.values(g.players).filter((p) => p.clubId === g.userClubId);
  const count = new Map<string, number>();
  for (const p of mine) { const id = agentOf(g, p).id; count.set(id, (count.get(id) ?? 0) + 1); }
  const list = agencies(g).filter((a) => count.has(a.id) || relationship(g, a.id) !== 50)
    .sort((a, b) => (count.get(b.id) ?? 0) - (count.get(a.id) ?? 0) || relationship(g, b.id) - relationship(g, a.id)).slice(0, 10);
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr('Agents')}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr('Every player has an agency. Deals done, fees paid and promises kept improve the relationship; broken promises and unpaid fees sour it. A good relationship means lower wage and fee demands, and agents offering you their clients.')}</p>
      <div className="cr-wrap">
        <table className="fd-mini md-table">
          <thead><tr><th>{tr('Agency')}</th><th>{tr('Style')}</th><th className="fd-num">{tr('Your players')}</th><th>{tr('Relationship')}</th></tr></thead>
          <tbody>{list.map((a) => { const r = relationship(g, a.id); return (
            <tr key={a.id}><td>{a.name}</td><td className="fd-muted">{tr(STYLE_LABEL[a.style])}</td><td className="fd-num">{count.get(a.id) ?? 0}</td>
              <td><span className="md-meter" role="img" aria-label={tr('{0} of 100', { 0: r })}><span style={{ width: `${r}%` }} /></span> <span className={r >= 60 ? 'pred-up' : r < 40 ? 'pred-down' : 'fd-muted'}>{tr(relationWord(r))}</span></td></tr>
          ); })}</tbody>
        </table>
      </div>
    </section>
  );
}
