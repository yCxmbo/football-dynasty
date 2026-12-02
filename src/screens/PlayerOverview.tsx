import { ATTRIBUTE_GROUPS, POSITION_WEIGHTS, POS_GROUP } from '../engine/ratings';
import type { Player } from '../engine/types';
import { tr } from '../i18n';

/** Only plot exact attributes when scouting knowledge permits them. */
export default function PlayerOverview({ player: p, showAttributes }: { player: Player; showAttributes: boolean }) {
  const stats = [
    { label: tr("Apps"), value: p.current.apps },
    { label: tr("Goals"), value: p.current.goals },
    { label: tr("Assists"), value: p.current.assists },
    { label: tr("Average rating"), value: p.current.apps ? (p.current.ratingSum / p.current.apps).toFixed(2) : '—' },
    p.pos === 'GK'
      ? { label: tr("Clean sheets"), value: p.current.cleanSheets ?? 0 }
      : { label: tr("Player of the match"), value: p.current.potm ?? 0 },
  ];
  const keys = POSITION_WEIGHTS[POS_GROUP[p.pos] ?? 'CM'].key;
  const axes = keys.filter((k) => Number.isFinite(p.attributes[k]));
  const point = (i: number, value: number) => {
    const a = i * 2 * Math.PI / axes.length - Math.PI / 2;
    const r = 92 * Math.max(0, Math.min(20, value)) / 20;
    return [110 + Math.cos(a) * r, 110 + Math.sin(a) * r].map((v) => v.toFixed(2)).join(',');
  };
  const polygon = (value: number) => axes.map((_, i) => point(i, value)).join(' ');
  const radar = axes.map((k, i) => point(i, p.attributes[k])).join(' ');
  const groups = p.pos === 'GK' ? ['Goalkeeping', 'Mental', 'Physical'] as const : ['Technical', 'Mental', 'Physical'] as const;
  return (
    <section className="player-overview">
      <div className="pg-card player-overview__season">
        <h2 className="pg-h">{tr("Season")}</h2>
        <dl className="player-overview__stats">
          {stats.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
      {showAttributes && axes.length >= 3 ? <div className="pg-card player-overview__attributes">
        <h2 className="pg-h">{tr("Attributes")}</h2>
        <div className="player-overview__chart">
          <svg viewBox="0 0 220 220" aria-hidden="true" className="player-radar">
            {[5, 10, 15, 20].map((v) => <polygon key={v} points={polygon(v)} className="player-radar__grid" />)}
            {axes.map((k, i) => <polyline key={k} points={`110,110 ${point(i, 20)}`} className="player-radar__grid" />)}
            <polygon points={radar} className="player-radar__area" />
            {axes.map((k, i) => { const [cx, cy] = point(i, p.attributes[k]).split(','); return <circle key={k} cx={cx} cy={cy} r="3" className="player-radar__dot" />; })}
          </svg>
          <dl className="player-radar__legend">
            {axes.map((k) => <div key={k}><dt>{tr(k)}</dt><dd>{p.attributes[k]}</dd></div>)}
          </dl>
        </div>
        <div className="player-overview__groups">
          {groups.map((group) => {
            const values = ATTRIBUTE_GROUPS[group].map((k) => p.attributes[k]).filter(Number.isFinite);
            const avg = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
            return <div key={group}><div><span>{tr(group)}</span><strong>{values.length ? avg.toFixed(1) : '—'}</strong></div><span className="player-overview__track" aria-hidden="true"><span style={{ width: `${Math.min(100, Math.max(0, avg * 5))}%` }} /></span></div>;
          })}
        </div>
      </div> : null}
    </section>
  );
}
