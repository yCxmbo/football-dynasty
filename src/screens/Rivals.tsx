import { managerOf } from '../engine/managers';
import { grudgeWord } from '../engine/rivals';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';
import type { Screen } from './shared';

/** Career: your rival managers, how bitter it is, and your record against each. */
export function RivalsCard({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const r = g.rivals; // refreshed by the engine each day (read-only here)
  if (!r?.list.length) return null;
  const all = g.managers?.all ?? {};
  return (
    <section className="pg-card" aria-labelledby="rv-h">
      <h2 className="pg-h" id="rv-h">{tr('Rival managers')}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr('Your derby rivals’ managers and those closest to you in the league. Before you meet one, the press ask about him: respect cools things, a jibe fires up both dressing rooms.')}</p>
      <ul className="rv-list">
        {r.list.map((x) => {
          const m = all[x.mgrId];
          if (!m) return null;
          return (
            <li key={x.mgrId} className="rv-item">
              <div><strong>{m.name}</strong> <span className="fd-muted">· {m.clubId ? <button type="button" className="pg-link club-name" onClick={() => go('club', m.clubId)}>{g.clubs[m.clubId]?.name}</button> : tr('out of work')}{x.reason === 'derby' ? ` · ${tr('derby')}` : ''}</span></div>
              <div className="rv-row">
                <span className="md-meter" role="img" aria-label={tr('Grudge {0} of 100', { 0: x.grudge })}><span style={{ width: `${x.grudge}%`, background: x.grudge >= 60 ? 'var(--warn, #e0a030)' : undefined }} /></span>
                <span className={x.grudge >= 60 ? 'pred-down' : 'fd-muted'}>{tr(grudgeWord(x.grudge))}</span>
                <span className="fd-muted">· {tr('{0} won, {1} drawn, {2} lost', { 0: x.w, 1: x.d, 2: x.l })}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** A small tag on fixtures against a rival's side. */
export function RivalTag({ g, clubId }: { g: GameState; clubId: string }) {
  const m = managerOf(g, clubId), r = m ? g.rivals?.list.find((x) => x.mgrId === m.id) : undefined;
  if (!r) return null;
  return <span className="derby-tag rv-tag" title={tr('Rival manager: {0}', { 0: g.managers?.all[r.mgrId]?.name ?? '' })}>{tr('Rival')}</span>;
}
