/* Rotation advice for your next match (engine/rotation.ts): who to rest, why, and who comes in. Nothing changes
   until you swap; "Keep him" keeps a player in for this match. */
import { repairLineup } from '../engine/game';
import { applyRotation, keepForNext, rotationAdvice } from '../engine/rotation';
import type { GameState } from '../engine/types';
import { tr, trMsg } from '../i18n';

export function RotationCard({ g, update, always }: { g: GameState; update: (fn: (d: GameState) => void) => void; always?: boolean }) {
  const advice = rotationAdvice(g, repairLineup(g));
  if (!advice.length && !always) return null;
  const name = (id: string) => g.players[id]?.name ?? '—';
  const apply = (which: typeof advice) => update((d) => { d.lineup = repairLineup(d); applyRotation(d, which); });
  return (
    <section className="pg-card rot" aria-labelledby="rot-h">
      <div className="rot__head">
        <h2 className="pg-h" id="rot-h" style={{ margin: 0 }}>{tr('Rotation for the next match')}</h2>
        {advice.length > 1 ? <button type="button" className="fd-btn fd-btn--primary fd-btn--sm" onClick={() => apply(advice)}>{tr('Make all {0} changes', { 0: advice.length })}</button> : null}
      </div>
      {advice.length ? (
        <ul className="st-list">
          {advice.map((a) => (
            <li key={a.offId} className="rot__row">
              <span><strong>{tr('Rest {0}', { 0: name(a.offId) })}</strong> → {name(a.onId)}<br /><span className="fd-muted">{trMsg(a.reason)}</span></span>
              <span className="pg-row">
                <button type="button" className="fd-btn fd-btn--secondary fd-btn--sm" onClick={() => apply([a])}>{tr('Swap')}</button>
                <button type="button" className="pg-link" onClick={() => update((d) => keepForNext(d, a.offId))}>{tr('Keep him')}</button>
              </span>
            </li>
          ))}
        </ul>
      ) : <p className="hm-note" style={{ margin: 0 }}>{tr('Everyone in your line-up is fresh enough, with no bigger match close behind.')}</p>}
    </section>
  );
}
