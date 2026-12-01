import { OWNERS, ownerOf } from '../engine/ownership';
import { seasonLabel, type GameState } from '../engine/types';
import { tr, trMsg } from '../i18n';

/** The club's owners in one line (club pages). */
export function OwnerLine({ g, clubId }: { g: GameState; clubId: string }) {
  const o = ownerOf(g, clubId);
  return (
    <p className="hm-note own-line">
      <span className={`own-chip own-${o.kind}`}>{tr(OWNERS[o.kind].label)}</span>{' '}
      {o.since ? tr('Taken over by {0} in {1}', { 0: trMsg(o.name), 1: seasonLabel(o.since) }) : trMsg(o.name)}
      {o.investor !== undefined ? <> {tr('· a minority investor since {0}', { 0: seasonLabel(o.investor) })}</> : null}
    </p>
  );
}

/** Your club's owners and what they mean for you (Career, in the club vision). */
export function OwnerPanel({ g }: { g: GameState }) {
  const o = ownerOf(g, g.userClubId);
  const p = OWNERS[o.kind];
  const pct = (x: number) => `${x >= 1 ? '+' : '−'}${Math.round(Math.abs(x - 1) * 100)}%`;
  const facts: string[] = [];
  if (p.transfer !== 1) facts.push(tr('Transfer budget {0}', { 0: pct(p.transfer) }));
  if (p.wages !== 1) facts.push(tr('Wage budget {0}', { 0: pct(p.wages) }));
  if (p.injection) facts.push(tr('Money put in every season'));
  if (p.reinvest) facts.push(tr('{0}% of player sales to reinvest', { 0: Math.round(p.reinvest * 100) }));
  facts.push(p.impatience > 3 ? tr('Little patience') : p.impatience < -3 ? tr('Very patient') : tr('Ordinary patience'));
  return (
    <div className="own-panel">
      <OwnerLine g={g} clubId={g.userClubId} />
      <p className="hm-note">{tr(p.desc)}</p>
      <ul className="own-facts">{facts.map((f) => <li key={f}>{f}</li>)}</ul>
    </div>
  );
}
