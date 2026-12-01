import { useMemo, useState } from 'react';
import { ChartNav } from './ChartNav';
import { legacyOf, RANKS, type LegacyEvent, type Legacy as LegacyT } from '../engine/legacy';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { tr, ordinalFor } from '../i18n';

const PARTS: Array<[keyof LegacyT['parts'], string, string]> = [
  ['seasons', 'Seasons in charge', '10 a season'],
  ['finishes', 'League finishes', 'Higher finishes, higher divisions'],
  ['trophies', 'Trophies', 'More for a small club'],
  ['movement', 'Promotions and setbacks', 'Promotions, relegations and the sack'],
  ['youth', 'Young players', 'Players aged 21 or under given regular games'],
  ['loyalty', 'Loyalty', 'Five seasons or more at one club'],
  ['honours', 'Awards and legends', 'Manager awards, club legends and achievements'],
];

/** One timeline line in words. */
export function eventText(e: LegacyEvent): string {
  switch (e.kind) {
    case 'joined': return tr('Took charge of {0}', { 0: e.club ?? '' });
    case 'left': return tr('Left {0}', { 0: e.club ?? '' });
    case 'resigned': return tr('Resigned at {0}', { 0: e.club ?? '' });
    case 'sacked': return tr('Sacked by {0}', { 0: e.club ?? '' });
    case 'trophy': return tr('Won the {0}', { 0: e.name ?? '' });
    case 'promoted': return tr('Promoted from the {0}', { 0: e.name ?? '' });
    case 'relegated': return tr('Relegated from the {0}', { 0: e.name ?? '' });
    case 'finish': return tr('Finished {0} in the {1}', { 0: ordinalFor(e.n ?? 0), 1: e.name ?? '' });
    case 'award': return tr(e.name ?? '');
    case 'legend': return tr('{0} retired a club legend ({1} games, {2} goals)', { 0: e.name ?? '', 1: e.n ?? 0, 2: e.m ?? 0 });
    case 'youth': return tr('Gave regular games to {0} players aged 21 or under', { 0: e.n ?? 0 });
    case 'loyalty': return tr('{0} seasons in charge of {1}', { 0: e.n ?? 0, 1: e.club ?? '' });
  }
}

const ICON: Record<LegacyEvent['kind'], string> = {
  joined: '→', left: '←', resigned: '←', sacked: '✕', trophy: '★', promoted: '▲', relegated: '▼', finish: '●', award: '◆', legend: '♦', youth: '+', loyalty: '∞',
};

const H = 170, PAD = { l: 34, r: 8, t: 10, b: 24 };

function SeasonChart({ l }: { l: LegacyT }) {
  const pts = l.seasons;
  const [cur, setCur] = useState<number | null>(null);
  const W = Math.max(280, pts.length * 38 + PAD.l + PAD.r);
  const hi = Math.max(20, ...pts.map((p) => p.points)), lo = Math.min(0, ...pts.map((p) => p.points));
  const y = (v: number) => PAD.t + ((hi - v) / Math.max(1, hi - lo)) * (H - PAD.t - PAD.b);
  const bw = Math.min(28, (W - PAD.l - PAD.r) / Math.max(1, pts.length) - 6);
  const x = (i: number) => PAD.l + i * ((W - PAD.l - PAD.r) / Math.max(1, pts.length)) + 3;
  const best = pts.reduce((b, p) => (p.points > (b?.points ?? -Infinity) ? p : b), pts[0]);
  const summary = pts.length
    ? tr('{0} seasons; best {1} with {2} points; latest {3} with {4}.', { 0: pts.length, 1: best.season, 2: best.points, 3: pts[pts.length - 1].season, 4: pts[pts.length - 1].points })
    : tr('No finished seasons yet.');
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr('Points by season')}</h2>
      {pts.length ? (
        <div className="lg-chart">
          <ChartNav label={summary} count={pts.length} index={cur} setIndex={setCur} describe={(i) => tr('{0}, {1}: {2} points', { 0: pts[i].season, 1: pts[i].club, 2: pts[i].points })}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ height: H, minWidth: Math.min(W, 640) }}>
            <line className="ma-grid" x1={PAD.l} x2={W - PAD.r} y1={y(0)} y2={y(0)} />
            <text className="ma-axis" x={PAD.l - 6} y={y(hi) + 4} textAnchor="end">{hi}</text>
            <text className="ma-axis" x={PAD.l - 6} y={y(0) + 4} textAnchor="end">0</text>
            {pts.map((p, i) => (
              <g key={p.season}>
                <rect className={`${p.points >= 0 ? 'lg-bar' : 'lg-bar is-neg'}${cur === i ? ' is-cur' : ''}`} onMouseEnter={() => setCur(i)} onMouseLeave={() => setCur(null)} x={x(i)} width={bw} y={Math.min(y(p.points), y(0))} height={Math.max(1, Math.abs(y(p.points) - y(0)))} rx={2}>
                  <title>{`${p.season} · ${p.club}: ${p.points}`}</title>
                </rect>
                {pts.length <= 12 || i % 2 === 0 ? <text className="ma-axis" x={x(i) + bw / 2} y={H - 8} textAnchor="middle">{p.season.slice(2)}</text> : null}
              </g>
            ))}
          </svg>
          </ChartNav>
        </div>
      ) : null}
      <p className="hm-note">{summary}</p>
      {pts.length ? (
        <details className="ma-table">
          <summary className="fd-label">{tr('As a table')}</summary>
          <table className="fd-mini"><thead><tr><th>{tr('Season')}</th><th>{tr('Club')}</th><th className="fd-num">{tr('Points')}</th></tr></thead><tbody>
            {pts.map((p) => <tr key={p.season}><td>{p.season}</td><td>{p.club}</td><td className="fd-num">{p.points}</td></tr>)}
          </tbody></table>
        </details>
      ) : null}
    </section>
  );
}

export default function Legacy({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const l = useMemo(() => legacyOf(g), [g]);
  const bySeason = useMemo(() => {
    const m = new Map<string, LegacyEvent[]>();
    for (const e of l.events) m.set(e.season, [...(m.get(e.season) ?? []), e]);
    return [...m.entries()];
  }, [l]);
  const floor = [...RANKS].reverse().find(([at]) => l.score >= at)?.[0] ?? 0;
  const pct = l.rank.next ? Math.round(((l.score - floor) / (l.rank.next.at - floor)) * 100) : 100;
  const c = l.counts;
  const tiles: Array<[string, number]> = [
    [tr('Seasons'), c.seasons], [tr('Clubs'), c.clubs], [tr('Trophies'), c.trophies], [tr('Promotions'), c.promotions],
    [tr('Young players'), c.youngsters], [tr('Club legends'), c.legends],
  ];
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <div>
        <h1 className="pg-title">{tr('Legacy')}</h1>
        <p className="hm-note" style={{ margin: 0 }}>{tr('Your dynasty score: everything you have built as a manager, at every club, in one number.')}</p>
      </div>
      <section className="pg-card lg-head">
        <div className="lg-score">
          <span className="fd-label">{tr('Dynasty score')}</span>
          <strong>{l.score.toLocaleString()}</strong>
          <span className="lg-rank">{tr(l.rank.title)}</span>
        </div>
        <div className="lg-next">
          {l.rank.next ? (
            <>
              <div className="lg-meter" role="meter" aria-valuemin={floor} aria-valuemax={l.rank.next.at} aria-valuenow={l.score} aria-label={tr('Progress to {0}', { 0: tr(l.rank.next.title) })}>
                <span style={{ width: `${Math.max(2, Math.min(100, pct))}%` }} />
              </div>
              <p className="hm-note">{tr('{0} points to {1}', { 0: l.rank.next.at - l.score, 1: tr(l.rank.next.title) })}</p>
            </>
          ) : <p className="hm-note">{tr('The highest rank there is.')}</p>}
          <button type="button" className="pg-link" onClick={() => go('career')}>{tr('Manager career')}</button>
        </div>
      </section>
      <div className="lg-tiles">
        {tiles.map(([k, v]) => <div key={k} className="hm-stat"><span className="fd-muted">{k}</span><strong>{v}</strong></div>)}
      </div>
      <div className="pg-grid2">
        <section className="pg-card">
          <h2 className="pg-h">{tr('Where the points came from')}</h2>
          <table className="fd-mini"><tbody>
            {PARTS.map(([k, label, hint]) => (
              <tr key={k}><td><strong>{tr(label)}</strong><br /><span className="fd-muted">{tr(hint)}</span></td><td className="fd-num">{l.parts[k]}</td></tr>
            ))}
            <tr><td><strong>{tr('Total')}</strong></td><td className="fd-num"><strong>{l.score}</strong></td></tr>
          </tbody></table>
        </section>
        <SeasonChart l={l} />
      </div>
      <section className="pg-card">
        <h2 className="pg-h">{tr('Timeline')}</h2>
        {bySeason.length ? (
          <ol className="lg-timeline">
            {bySeason.map(([season, evs]) => (
              <li key={season}>
                <span className="lg-season">{season}</span>
                <ul>
                  {evs.map((e, i) => (
                    <li key={i} className={`lg-ev lg-${e.kind}`}>
                      <span className="lg-icon" aria-hidden="true">{ICON[e.kind]}</span>
                      <span>{eventText(e)}</span>
                      {e.points ? <span className="fd-muted lg-pts">{e.points > 0 ? `+${e.points}` : e.points}</span> : null}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        ) : <p className="hm-note">{tr('Your story starts with your first season.')}</p>}
      </section>
    </div>
  );
}
