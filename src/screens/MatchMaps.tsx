import { useState } from 'react';
import { ChartNav } from './ChartNav';
import { HEAT_COLS, HEAT_ROWS, passMap } from '../engine/flow';
import type { MatchAnalysis } from '../engine/types';
import { tr } from '../i18n';

/* Pitch maps under the match analysis: territory (where the ball was), shots (where they came from) and the pass
   map (average positions and who combined most). Drawn with your side attacking left to right. Each has a one-line
   summary for screen readers and a table view. */

const PW = 105, PH = 68; // pitch in metres
const SRC_LABEL: Record<string, string> = { open: 'Open play', counter: 'Counter-attack', penalty: 'Penalty', corner: 'Corner', 'free kick': 'Free kick' };

function Pitch({ half, children, label }: { half?: boolean; children: React.ReactNode; label: string }) {
  const w = half ? PW / 2 : PW;
  return (
    <svg className="mm-pitch" viewBox={`${half ? PW / 2 : 0} 0 ${w} ${PH}`} role="img" aria-label={label} preserveAspectRatio="xMidYMid meet">
      <rect className="mm-grass" x={0} y={0} width={PW} height={PH} />
      <g className="mm-lines">
        <rect x={0.5} y={0.5} width={PW - 1} height={PH - 1} />
        <line x1={PW / 2} x2={PW / 2} y1={0.5} y2={PH - 0.5} />
        <circle cx={PW / 2} cy={PH / 2} r={9.15} />
        <rect x={0.5} y={PH / 2 - 20.16} width={16.5} height={40.32} />
        <rect x={PW - 17} y={PH / 2 - 20.16} width={16.5} height={40.32} />
        <rect x={0.5} y={PH / 2 - 9.16} width={5.5} height={18.32} />
        <rect x={PW - 6} y={PH / 2 - 9.16} width={5.5} height={18.32} />
        <circle cx={11} cy={PH / 2} r={0.4} className="mm-spot" /><circle cx={PW - 11} cy={PH / 2} r={0.4} className="mm-spot" />
      </g>
      {children}
    </svg>
  );
}

const zoneName = (col: number, row: number) => {
  const third = col < 2 ? tr('your defensive third') : col < 4 ? tr('midfield') : tr('the attacking third');
  const lane = row === 0 ? tr('left') : row === 1 ? tr('centre') : tr('right');
  return `${third}, ${lane}`;
};

export default function MatchMaps({ a, names, us }: { a: MatchAnalysis; names: [string, string]; us: 0 | 1 }) {
  const [tab, setTab] = useState<'heat' | 'shots' | 'passes'>('heat');
  const [whose, setWhose] = useState<0 | 1>(us);
  const [cur, setCur] = useState<number | null>(null);
  const pickTab = (t: typeof tab) => { setTab(t); setCur(null); };
  if (!a.heat && !a.chances.some((c) => c.x !== undefined)) return null;
  const them = (1 - us) as 0 | 1;
  // from your side's point of view: you attack left to right
  const flipX = (along: number) => (us === 0 ? along : 1 - along);
  const flipY = (across: number) => (us === 0 ? across : 1 - across);

  // territory
  const heat = a.heat ?? [];
  const total = heat.reduce((x, y) => x + y, 0) || 1;
  const cells = heat.map((v, i) => {
    const c0 = i % HEAT_COLS, r0 = Math.floor(i / HEAT_COLS);
    const col = us === 0 ? c0 : HEAT_COLS - 1 - c0, row = us === 0 ? r0 : HEAT_ROWS - 1 - r0;
    return { col, row, share: v / total };
  });
  const maxShare = Math.max(0.0001, ...cells.map((c) => c.share));
  // read zone by zone along the pitch: your goal to theirs, left to right
  const byZone = cells.map((c, i) => [c.col * HEAT_ROWS + c.row, i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const thirds = [0, 1, 2].map((t) => Math.round(cells.filter((c) => Math.floor(c.col / 2) === t).reduce((x, c) => x + c.share, 0) * 100));
  const top = [...cells].sort((x, y) => y.share - x.share)[0];
  const heatLabel = tr('Where the ball was: {0}% in your defensive third, {1}% in midfield, {2}% in the attacking third; most of all in {3}.', { 0: thirds[0], 1: thirds[1], 2: thirds[2], 3: top ? zoneName(top.col, top.row) : '' });

  // shots: both sides on one half each (yours attack the right goal, theirs the left)
  const shots = a.chances.filter((c) => c.x !== undefined);
  const spot = (c: (typeof shots)[number]) => {
    const mine = c.side === us;
    const x = mine ? PW - c.x! : c.x!;
    const y = PH / 2 + (mine ? c.y! : -c.y!) * 20;
    return { x, y };
  };
  const xgSum = (side: 0 | 1) => shots.filter((c) => c.side === side).reduce((x, c) => x + (c.v ?? 0), 0);
  const shotLabel = tr('{0}: {1} shots, {2} goals; {3}: {4} shots, {5} goals.', {
    0: names[us], 1: shots.filter((c) => c.side === us).length, 2: shots.filter((c) => c.side === us && c.goal).length,
    3: names[them], 4: shots.filter((c) => c.side === them).length, 5: shots.filter((c) => c.side === them && c.goal).length });

  // pass map
  const pm = passMap(a, whose);
  const mine = whose === us;
  const node = (n: { x: number; y: number }) => ({ x: (mine ? flipX(n.x) : 1 - flipX(n.x)) * PW, y: (mine ? flipY(n.y) : 1 - flipY(n.y)) * PH });
  const pos = new Map(pm?.nodes.map((n) => [n.n, node(n)]) ?? []);
  const maxLink = Math.max(1, ...(pm?.links.map((l) => l[2]) ?? [1]));
  const surname = (n: string) => n.split(' ').slice(-1)[0];
  const passLabel = pm?.links.length
    ? tr('{0}: the most frequent combinations were {1}.', { 0: names[whose], 1: pm.links.slice(0, 3).map(([p, q]) => `${surname(p)}–${surname(q)}`).join(', ') })
    : tr('Not enough of the match yet.');

  return (
    <div className="mm">
      <div className="mm-tabs" role="tablist" aria-label={tr('Pitch maps')}>
        {([['heat', tr('Territory')], ['shots', tr('Shot map')], ['passes', tr('Pass map')]] as const).map(([k, label]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={`mm-tab${tab === k ? ' is-on' : ''}`} onClick={() => pickTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'heat' ? (
        <>
          <ChartNav label={heatLabel} count={cells.length} index={cur} setIndex={setCur} describe={(i) => tr('{0}: {1}% of the match', { 0: zoneName(cells[byZone[i]].col, cells[byZone[i]].row), 1: Math.round(cells[byZone[i]].share * 100) })}>
          <Pitch label={heatLabel}>
            {cur !== null ? <rect className="mm-cur" x={(cells[byZone[cur]].col * PW) / HEAT_COLS} y={(cells[byZone[cur]].row * PH) / HEAT_ROWS} width={PW / HEAT_COLS} height={PH / HEAT_ROWS} /> : null}
            {cells.map((c, i) => <rect key={i} className="mm-heat" x={(c.col * PW) / HEAT_COLS} y={(c.row * PH) / HEAT_ROWS} width={PW / HEAT_COLS} height={PH / HEAT_ROWS} style={{ opacity: (c.share / maxShare) * 0.75 }} />)}
            <text className="mm-arrow" x={PW / 2} y={PH - 2.5} textAnchor="middle">{tr('{0} attack →', { 0: names[us] })}</text>
          </Pitch>
          </ChartNav>
          <p className="hm-note">{heatLabel}</p>
          <details className="ma-table">
            <summary className="fd-label">{tr('As a table')}</summary>
            <table className="fd-mini"><thead><tr><th>{tr('Third')}</th><th className="fd-num">{tr('Share')}</th></tr></thead><tbody>
              {[tr('Defensive third'), tr('Midfield'), tr('Attacking third')].map((t, i) => <tr key={t}><td>{t}</td><td className="fd-num">{thirds[i]}%</td></tr>)}
            </tbody></table>
          </details>
        </>
      ) : tab === 'shots' ? (
        <>
          <ChartNav label={shotLabel} count={shots.length} index={cur} setIndex={setCur} describe={(i) => { const c = shots[i]; return tr('{0}′ {1} ({2}): {3}, {4} m out, {5} xG{6}', { 0: c.m, 1: c.player ?? '', 2: names[c.side], 3: tr(SRC_LABEL[c.src]), 4: Math.round(Math.hypot(c.x!, (c.y ?? 0) * 20)), 5: (c.v ?? 0).toFixed(2), 6: c.goal ? ` · ${tr('Goal')}` : '' }); }}>
          <Pitch label={shotLabel}>
            {shots.map((c, i) => { const p = spot(c); return (
              <circle key={i} className={`mm-shot ${c.side === us ? 'ma-us' : 'ma-them'}${c.goal ? ' is-goal' : ''}${cur === i ? ' is-cur' : ''}`} cx={p.x} cy={p.y} r={0.9 + (c.v ?? 0.1) * 4}>
                <title>{`${c.m}′ ${c.player ?? ''} · ${tr(SRC_LABEL[c.src])} · ${(c.v ?? 0).toFixed(2)} xG${c.goal ? ` · ${tr('Goal')}` : ''}`}</title>
              </circle>
            ); })}
          </Pitch>
          </ChartNav>
          <div className="ma-legend" aria-hidden="true">
            <span className="ma-key"><span className="ma-swatch ma-us" />{names[us]} →</span>
            <span className="ma-key">← <span className="ma-swatch ma-them" />{names[them]}</span>
            <span className="ma-key">{tr('Filled: a goal · bigger: a better chance')}</span>
          </div>
          <p className="hm-note">{shotLabel}</p>
          <details className="ma-table">
            <summary className="fd-label">{tr('As a table')}</summary>
            <table className="fd-mini"><thead><tr><th>{tr('Minute')}</th><th>{tr('Player')}</th><th>{tr('Club')}</th><th className="fd-num">{tr('Distance')}</th><th className="fd-num">xG</th></tr></thead><tbody>
              {shots.map((c, i) => <tr key={i}><td>{c.m}′</td><td>{c.player ?? ''}{c.goal ? ` (${tr('Goal')})` : ''}</td><td>{names[c.side]}</td><td className="fd-num">{Math.round(Math.hypot(c.x!, (c.y ?? 0) * 20))} m</td><td className="fd-num">{(c.v ?? 0).toFixed(2)}</td></tr>)}
              <tr><td colSpan={4}><strong>{tr('Total')}</strong></td><td className="fd-num">{names[us]} {xgSum(us).toFixed(2)} · {names[them]} {xgSum(them).toFixed(2)}</td></tr>
            </tbody></table>
          </details>
        </>
      ) : (
        <>
          <div className="mm-toggle" role="group" aria-label={tr('Whose passes')}>
            {([us, them] as const).map((sd) => <button key={sd} type="button" aria-pressed={whose === sd} className={`mm-tab${whose === sd ? ' is-on' : ''}`} onClick={() => { setWhose(sd); setCur(null); }}>{names[sd]}</button>)}
          </div>
          <ChartNav label={passLabel} count={pm?.links.length ?? 0} index={cur} setIndex={setCur} describe={(i) => { const [p, q, n] = pm!.links[i]; return tr('{0} and {1}: {2} moves together', { 0: p, 1: q, 2: n }); }}>
          <Pitch label={passLabel}>
            {pm?.links.map(([p, q, n], i) => { const A = pos.get(p), B = pos.get(q); return A && B ? <line key={i} className={`mm-link ${mine ? 'ma-us' : 'ma-them'}${cur === i ? ' is-cur' : ''}`} x1={A.x} y1={A.y} x2={B.x} y2={B.y} style={{ strokeWidth: 0.4 + (n / maxLink) * 2.2, opacity: 0.35 + (n / maxLink) * 0.55 }} /> : null; })}
            {pm?.nodes.map((n) => { const p = pos.get(n.n)!; return (
              <g key={n.n}>
                <circle className={`mm-node ${mine ? 'ma-us' : 'ma-them'}`} cx={p.x} cy={p.y} r={2.2} />
                <text className="mm-name" x={p.x} y={p.y - 3.2} textAnchor="middle">{surname(n.n)}</text>
              </g>
            ); })}
            <text className="mm-arrow" x={PW / 2} y={PH - 2.5} textAnchor="middle">{mine ? tr('{0} attack →', { 0: names[whose] }) : tr('← {0} attack', { 0: names[whose] })}</text>
          </Pitch>
          </ChartNav>
          <p className="hm-note">{passLabel} {tr('Lines: who combined most; dots: average positions.')}</p>
          {pm?.links.length ? (
            <details className="ma-table">
              <summary className="fd-label">{tr('As a table')}</summary>
              <table className="fd-mini"><thead><tr><th>{tr('Players')}</th><th className="fd-num">{tr('Moves')}</th></tr></thead><tbody>
                {pm.links.map(([p, q, n]) => <tr key={p + q}><td>{p} – {q}</td><td className="fd-num">{n}</td></tr>)}
              </tbody></table>
            </details>
          ) : null}
        </>
      )}
    </div>
  );
}
