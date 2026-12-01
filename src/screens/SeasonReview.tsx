import { useEffect, useRef, useState } from 'react';
import { ChartNav } from './ChartNav';
import { FD } from '../ds';
import { seasonCardData, type SeasonCard } from '../engine/seasoncard';
import { canShareFiles, downloadCard, drawSeasonCard, shareCard } from './shareCard';
import { boardTarget, seasonOver } from '../engine/game';
import { fanWord } from '../engine/fans';
import { confidenceWord } from '../engine/career';
import { buildReview, type SeasonReview as Review } from '../engine/seasonreview';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { tr, ordinalFor as ordinal } from '../i18n';

/** The season in review: this season (so far, or just finished) and the archive of past ones. */
export default function SeasonReview({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const live = buildReview(g, g.clubs[g.userClubId]?.league ? boardTarget(g, g.userClubId).text : undefined);
  const all: Array<{ r: Review; current: boolean }> = [...(live && live.course.length ? [{ r: live, current: true }] : []), ...(g.reviews ?? []).map((r) => ({ r, current: false }))];
  const [i, setI] = useState(0);
  const [card, setCard] = useState<SeasonCard | null>(null);
  if (!all.length) return <div className="pg-stack"><div className="pg-head"><div><h1 className="pg-title">{tr("Season review")}</h1><p className="pg-sub">{tr("Play a few league weeks and the review fills in.")}</p></div></div></div>;
  const { r, current } = all[Math.min(i, all.length - 1)];
  const over = current && seasonOver(g);
  const player = (id: string, name: string) => g.players[id] ? <button type="button" className="pg-link club-name" onClick={() => go('player', id)}><strong>{name}</strong></button> : <strong>{name}</strong>;
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="pg-title">{r.season}{tr(" in review")}</h1>
          <p className="pg-sub">{r.club} · {r.league}{current && !over ? tr(" · so far") : ''}{r.target ? tr(" · the board wanted {0}", { 0: r.target }) : ''}</p>
        </div>
        <div className="pg-row" style={{ gap: 8, flexWrap: 'wrap' }}>
        <FD.Button variant="secondary" onClick={() => setCard(seasonCardData(g, r, current, seasonOver(g)))}>{tr("Season card")}</FD.Button>
        {all.length > 1 ? (
          <select className="fd-input" value={i} aria-label={tr("Season")} onChange={(e) => setI(Number(e.target.value))} style={{ width: 'auto' }}>
            {all.map((x, k) => <option key={k} value={k}>{x.r.season}{x.current ? (seasonOver(g) ? tr(" (just finished)") : tr(" (so far)")) : ''} · {x.r.club}</option>)}
          </select>
        ) : null}
        </div>
      </div>
      {card ? <CardDialog card={card} onClose={() => setCard(null)} /> : null}
      <div className="hm-strip sr-strip">
        <div className="hm-stat"><span className="fd-label">{current && !over ? tr("Position") : tr("Finished")}</span><strong>{ordinal(r.pos)}</strong><span className="fd-muted">of {r.of}</span></div>
        <div className="hm-stat"><span className="fd-label">{tr("Points")}</span><strong>{r.pts}</strong><span className="fd-muted">{r.w}{tr(" won · ")}{r.d}{tr(" drawn · ")}{r.l} lost</span></div>
        <div className="hm-stat"><span className="fd-label">{tr("Goals")}</span><strong>{r.gf}–{r.ga}</strong><span className="fd-muted">difference {r.gf - r.ga > 0 ? '+' : ''}{r.gf - r.ga}</span></div>
        <div className="hm-stat"><span className="fd-label">{tr("Board")}</span><strong>{tr(confidenceWord(r.board))}</strong><span className="fd-muted">confidence {r.board}/100</span></div>
        <div className="hm-stat"><span className="fd-label">{tr("Supporters")}</span><strong>{r.fans !== undefined ? tr(fanWord(r.fans)) : '—'}</strong><span className="fd-muted">{r.fans !== undefined ? `mood ${Math.round(r.fans)}/100` : 'not tracked then'}</span></div>
      </div>
      {r.course.length > 1 ? <Course course={r.course} of={r.of} /> : null}
      <div className="sr-grid">
        <List title={tr("Top scorers")} empty={tr("No goals yet.")} rows={r.scorers.map((x) => [player(x.id, x.name), `${x.goals} in ${x.apps}`])} />
        <List title={tr("Best performers")} empty={tr("Nobody has eight games yet.")} rows={r.best.map((x) => [player(x.id, x.name), `${x.rating.toFixed(2)} average · ${x.apps} apps`])} />
        <List title={tr("Signings")} empty={tr("No new signings played three games.")} rows={r.signings.map((x) => [player(x.id, x.name), `${x.rating.toFixed(2)} average · ${x.apps} apps${x.goals ? ` · ${x.goals} goals` : ''}`])} />
        <List title={tr("Young players")} empty={tr("No player aged 21 or under played five games.")} rows={r.youngsters.map((x) => [player(x.id, x.name), `${x.age} · ${x.apps} apps`])} />
        <List title={tr("Cups")} empty={tr("No cup runs.")} rows={r.cups.map((c) => [<strong key={c.name}>{c.name}</strong>, c.result])} />
        <List title={tr("Awards")} empty={current ? tr("Awards are announced when the season turns.") : tr("No awards this season.")} rows={r.awards.map((a, k) => [<span key={k}>{a}</span>, ''])} />
      </div>
    </div>
  );
}

/** A preview of the season card, to download or share. */
function CardDialog({ card, onClose }: { card: SeasonCard; onClose: () => void }) {
  const [src, setSrc] = useState<string>();
  const [msg, setMsg] = useState('');
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    void drawSeasonCard(card).then((c) => { if (live) setSrc(c.toDataURL('image/png')); });
    box.current?.querySelector<HTMLElement>('button')?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    return () => { live = false; window.removeEventListener('keydown', esc); };
  }, [card, onClose]);
  return (
    <div className="kb-help sc-card-dialog" role="dialog" aria-modal="true" aria-labelledby="card-h" onClick={onClose}>
      <div className="kb-help__box pg-card" ref={box} onClick={(e) => e.stopPropagation()}>
        <h2 className="pg-h" id="card-h">{tr("Season card · ")}{card.club.name} {card.season}</h2>
        {src ? <img className="sc-card-img" src={src} alt={tr("Season card: {0}, {1}, finished {2} of {3} with {4} points.", { 0: card.club.name, 1: card.season, 2: card.pos, 3: card.of, 4: card.pts })} /> : <p className="hm-note" role="status">{tr("Drawing the card…")}</p>}
        {msg ? <p className="fd-warn" role="status">{msg}</p> : null}
        <div className="pg-row" style={{ gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <FD.Button variant="ghost" onClick={onClose}>{tr("Close")}</FD.Button>
          {canShareFiles() ? <FD.Button variant="secondary" onClick={() => { shareCard(card).catch((e: Error) => { if (e.name !== 'AbortError') setMsg('Sharing didn\'t work here. Download the card instead.'); }); }}>{tr("Share")}</FD.Button> : null}
          <FD.Button onClick={() => { downloadCard(card).catch(() => setMsg('The card couldn\'t be saved.')); }}>{tr("Download")}</FD.Button>
        </div>
      </div>
    </div>
  );
}

function List({ title, rows, empty }: { title: string; rows: Array<[React.ReactNode, string]>; empty: string }) {
  return (
    <section className="pg-card">
      <h2 className="pg-h">{title}</h2>
      {rows.length ? <ul className="sr-list">{rows.map(([a, b], k) => <li key={k}><span>{a}</span><span className="fd-muted">{b}</span></li>)}</ul> : <p className="hm-note" style={{ margin: 0 }}>{empty}</p>}
    </section>
  );
}

/** League position week by week (1 at the top), with a table view. */
function Course({ course, of }: { course: number[]; of: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 640, H = 200, L = 30, R = 34, T = 12, B = 24;
  const x = (k: number) => L + (k / Math.max(1, course.length - 1)) * (W - L - R);
  const y = (pos: number) => T + ((pos - 1) / Math.max(1, of - 1)) * (H - T - B);
  const ticks = [...new Set([1, Math.ceil(of / 2), of])];
  const pts = course.map((p, k) => `${x(k)},${y(p)}`).join(' ');
  const last = course.length - 1;
  const best = Math.min(...course), worst = Math.max(...course);
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("League position, week by week")}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr("Highest ")}{ordinal(best)}{tr(", lowest ")}{ordinal(worst)}.</p>
      <div className="sr-chart">
        <ChartNav label={tr("League position over {0} weeks: from {1} to {2}, best {3}, worst {4}.", { 0: course.length, 1: ordinal(course[0]), 2: ordinal(course[last]), 3: ordinal(best), 4: ordinal(worst) })} count={course.length} index={hover} setIndex={setHover}
          describe={(k) => tr('Week {0}: {1}', { 0: k + 1, 1: ordinal(course[k]) })}>
        <svg viewBox={`0 0 ${W} ${H}`} onMouseLeave={() => setHover(null)}>
          {ticks.map((tk) => (
            <g key={tk}>
              <line x1={L} x2={W - R} y1={y(tk)} y2={y(tk)} className="sr-grid-line" />
              <text x={L - 8} y={y(tk) + 4} textAnchor="end" className="sr-axis">{tk}</text>
            </g>
          ))}
          <text x={L} y={H - 6} className="sr-axis">{tr("Week 1")}</text>
          <text x={W - R} y={H - 6} textAnchor="end" className="sr-axis">{tr("Week ")}{course.length}</text>
          <polyline points={pts} className="sr-line" />
          <circle cx={x(last)} cy={y(course[last])} r={4} className="sr-dot" />
          <text x={x(last) + 8} y={y(course[last]) + 4} className="sr-end">{ordinal(course[last])}</text>
          {hover !== null ? <circle cx={x(hover)} cy={y(course[hover])} r={5} className="sr-dot" /> : null}
          {course.map((p, k) => <rect key={k} x={x(k) - (W - L - R) / course.length / 2} y={T - 6} width={(W - L - R) / Math.max(1, course.length)} height={H - T - B + 12} fill="transparent" onMouseEnter={() => setHover(k)}><title>{`Week ${k + 1}: ${ordinal(p)}`}</title></rect>)}
        </svg>
        </ChartNav>
        {hover !== null ? <span className="sr-tip" style={{ left: `${(x(hover) / W) * 100}%` }}>{tr("Week ")}{hover + 1}: <strong>{ordinal(course[hover])}</strong></span> : null}
      </div>
      <details className="sr-table"><summary>{tr("Show as a table")}</summary>
        <table className="fd-mini"><thead><tr><th>{tr("Week")}</th><th>{tr("Position")}</th></tr></thead><tbody>{course.map((p, k) => <tr key={k}><td>{k + 1}</td><td>{ordinal(p)}</td></tr>)}</tbody></table>
      </details>
    </section>
  );
}
