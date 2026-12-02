import { pName } from '../engine/namesakes';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FD } from '../ds';
import { toCur } from '../store';
import { bestRoleOf } from '../engine/roles';
import { compareIds, onCompareChange, setCompare } from './compareStore';
import { attrRange, avgRating, leaders, METRICS, value, type Metric } from '../engine/stats';
import { knowledgeOf } from '../engine/transfers';
import { ATTRIBUTE_GROUPS, POSITION_WEIGHTS, POS_GROUP } from '../engine/ratings';
import { nationName } from '../engine/nations';
import { seasonLabel, type GameState, type Player } from '../engine/types';
import type { Screen } from './shared';
import { tr } from '../i18n';
import { badgeUrl } from './badge';

const fmt = (p: Player, m: Metric) => (m === 'rating' ? avgRating(p).toFixed(2) : String(value(p, m)));

/** League leaders this season, and a side-by-side comparison of up to three players. */
export default function StatsHub({ g, go, initialView }: { g: GameState; go: (s: Screen, id?: string) => void; initialView?: 'compare' }) {
  const home = g.clubs[g.userClubId].league ?? 'all';
  const [scope, setScope] = useState(home);
  const [view, setView] = useState<'leaders' | 'compare'>(initialView ?? 'leaders');
  const leagues = g.world.leagues.slice().sort((a, b) => (a.country === g.clubs[g.userClubId].country ? -1 : 0) - (b.country === g.clubs[g.userClubId].country ? -1 : 0) || a.tier - b.tier);
  const link = (p: Player) => <button type="button" className="pg-link club-name" onClick={() => go('player', p.id)}>{p.clubId === g.userClubId ? <strong className="fd-gold">{pName(p)}</strong> : p.name}</button>;
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Stats")}</h1><p className="pg-sub">{seasonLabel(g.year)}{tr(" · all competitions · your players in gold")}</p></div>
        <div className="fd-seg" role="tablist" aria-label={tr("Stats view")}>
          {([['leaders', 'Leaders'], ['compare', 'Compare players']] as const).map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={view === k} className={'fd-seg__opt' + (view === k ? ' is-on' : '')} onClick={() => setView(k)}>{tr(l)}</button>)}
        </div>
      </div>
      {view === 'leaders' ? (
        <>
          <label className="tac-field" style={{ maxWidth: 360 }}><span className="fd-label">{tr("League")}</span>
            <select className="fd-input" value={scope} onChange={(e) => setScope(e.target.value)} aria-label={tr("League")}>
              <option value="all">{tr("All leagues")}</option>
              {leagues.map((l) => <option key={l.id} value={l.id}>{l.name} · {g.world.countries.find((c) => c.id === l.country)?.name}</option>)}
            </select>
          </label>
          <div className="st-grid">
            {METRICS.map((m) => {
              const list = leaders(g, scope, m.id);
              return (
                <section key={m.id} className="pg-card">
                  <h2 className="pg-h">{tr(m.label)}</h2>
                  {list.length ? (
                    <table className="fd-mini"><thead><tr><th className="fd-num">#</th><th>{tr("Player")}</th><th>{tr("Club")}</th><th className="fd-num">{tr("Apps")}</th><th className="fd-num">{m.short}</th></tr></thead><tbody>
                      {list.map((p, i) => <tr key={p.id}><td className="fd-num fd-muted">{i + 1}</td><td>{link(p)}</td><td className="fd-muted">{g.clubs[p.clubId]?.short}</td><td className="fd-num">{p.current.apps}</td><td className="fd-num"><strong>{fmt(p, m.id)}</strong></td></tr>)}
                    </tbody></table>
                  ) : <p className="hm-note" style={{ margin: 0 }}>{tr("Nothing yet this season.")}</p>}
                </section>
              );
            })}
          </div>
        </>
      ) : <Compare g={g} link={link} />}
    </div>
  );
}

function PlayerPick({ g, value: id, onPick, label }: { g: GameState; value: string; onPick: (id: string) => void; label: string }) {
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const pick = (id: string) => { onPick(id); setQ(''); input.current?.focus(); };
  const matches = useMemo(() => {
    if (q.trim().length < 2) return [];
    const t = q.trim().toLowerCase();
    return Object.values(g.players).filter((p) => p.squad === 'First team' && p.name.toLowerCase().includes(t)).sort((a, b) => b.value - a.value).slice(0, 12);
  }, [g, q]);
  const p = g.players[id];
  return (
    <div className="sp-field">
      <span className="fd-label">{tr(label)}</span>
      <div className="fd-input"><input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "ArrowDown" && matches.length) { e.preventDefault(); results.current?.querySelector("button")?.focus(); } else if (e.key === "Escape" && q) { e.preventDefault(); e.stopPropagation(); setQ(""); } }} placeholder={p ? p.name : tr("Search a player")} aria-label={tr("{0}: search by name", { 0: label })} /></div>
      {matches.length ? (
        <div ref={results} className="st-results" role="group" aria-label={tr(label)} onKeyDown={(e) => { const buttons = Array.from(results.current?.querySelectorAll("button") ?? []); const i = buttons.indexOf(document.activeElement as HTMLButtonElement); if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (e.key === "ArrowUp" && i === 0) input.current?.focus(); else buttons[Math.max(0, Math.min(buttons.length - 1, i + (e.key === "ArrowDown" ? 1 : -1)))]?.focus(); } else if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setQ(""); input.current?.focus(); } }}>
          {matches.map((m) => <button key={m.id} type="button" aria-pressed={m.id === id} className="st-result" onClick={() => pick(m.id)}>{m.name} <span className="fd-muted">· {m.pos} · {g.clubs[m.clubId]?.short ?? tr("Free")}</span></button>)}
        </div>
      ) : null}
    </div>
  );
}

function Compare({ g, link }: { g: GameState; link: (p: Player) => JSX.Element }) {
  const mine = Object.values(g.players).filter((p) => p.clubId === g.userClubId && p.squad === 'First team').sort((a, b) => b.value - a.value);
  const lead = leaders(g, g.clubs[g.userClubId].league ?? 'all', 'goals', 1)[0];
  const [ids, setIds] = useState<string[]>(() => compareIds().length ? compareIds() : [mine[0]?.id, lead && lead.id !== mine[0]?.id ? lead.id : mine[1]?.id].filter(Boolean) as string[]);
  useEffect(() => onCompareChange(() => setIds(compareIds())), []);
  const set = (k: number, id: string) => { const n = [...ids]; if (n.includes(id) && n[k] !== id) return; n[k] = id; setCompare(n.filter(Boolean)); setIds(n.filter(Boolean)); };
  const ps = ids.map((id) => g.players[id]).filter(Boolean);
  const gk = ps.some((p) => p.pos === 'GK');
  const groups = gk ? (['Goalkeeping', 'Mental', 'Physical'] as const) : (['Technical', 'Mental', 'Physical'] as const);
  const known = (p: Player) => p.clubId === g.userClubId || knowledgeOf(g, p) >= 100;
  const shown = (p: Player, attr: string) => {
    const v = p.attributes[attr] ?? 10, k = knowledgeOf(g, p);
    if (known(p)) return { text: String(v), v };
    const [lo, hi] = attrRange(v, k);
    return { text: lo === hi ? String(lo) : `${lo}–${hi}`, v: undefined };
  };
  const money = (v: number) => FD.formatMoney(toCur(v, g.currency), g.currency);
  // [label, text, number to compare (higher is better unless `low`), low]
  type Row = [string, (p: Player) => string, ((p: Player) => number | undefined)?, boolean?];
  const rows: Row[] = [
    ['Club', (p) => g.clubs[p.clubId]?.name ?? tr("Free agent")], ['Position', (p) => p.pos], ['Age', (p) => String(p.age)], ['Nation', (p) => nationName(p.nationality)],
    ['Best role', (p) => (known(p) ? `${bestRoleOf(p).name} (${bestRoleOf(p).stars}★)` : tr("Scout him to know"))],
    ['Value', (p) => money(p.value), (p) => p.value], ['Wage', (p) => `${money(p.wage)}/wk`, (p) => p.wage, true], ['Contract until', (p) => `June ${p.contractEnd + 1}`],
    ['Apps', (p) => String(p.current.apps), (p) => p.current.apps], ['Goals', (p) => String(p.current.goals), (p) => p.current.goals], ['Assists', (p) => String(p.current.assists), (p) => p.current.assists],
    ['Average rating', (p) => (p.current.apps ? avgRating(p).toFixed(2) : '–'), (p) => (p.current.apps ? avgRating(p) : undefined)], ['Player of the match', (p) => String(p.current.potm ?? 0), (p) => p.current.potm ?? 0],
    ...(gk ? [['Clean sheets', (p: Player) => String(p.current.cleanSheets ?? 0), (p: Player) => p.current.cleanSheets ?? 0] as Row] : []),
  ];
  const best = (vals: Array<number | undefined>, low?: boolean) => {
    if (vals.length < 2 || vals.some((v) => v === undefined)) return -1;
    const n = vals as number[], b = low ? Math.min(...n) : Math.max(...n);
    return n.filter((v) => v === b).length === 1 ? n.indexOf(b) : -1;
  };
  const cell = (text: string, on: boolean, k: number) => <td key={k} className={on ? 'cmp-best' : undefined}>{text}{on ? <span className="cmp-mark" aria-label="best"> ▲</span> : null}</td>;
  return (
    <section className="pg-card">
      <div className="sp-grid" style={{ marginBottom: 12 }}>
        {[0, 1, 2].map((k) => <PlayerPick key={k} g={g} value={ids[k] ?? ''} onPick={(id) => set(k, id)} label={`Player ${'ABC'[k]}`} />)}
      </div>
      {ps.length ? <ComparisonOverview g={g} players={ps} link={link} /> : null}
      {ps.length ? (
        <div className="mg-scroll">
          <table className="fd-mini st-compare"><caption className="sr-only">{tr("Compare players")}</caption><thead><tr><th scope="col">{tr("Attributes")}</th>{ps.map((p) => <th key={p.id} scope="col">{link(p)} <button type="button" className="tr-saved__x" aria-label={`${tr("Remove")} ${pName(p)}`} onClick={() => { const n = ids.filter((x) => x !== p.id); setCompare(n); setIds(n); }}>×</button></th>)}</tr></thead><tbody>
            {rows.map(([label, f, num, low]) => { const b = num ? best(ps.map(num), low) : -1; return <tr key={label}><th scope="row" className="fd-muted">{tr(label)}</th>{ps.map((p, k) => cell(f(p), b === k, k))}</tr>; })}
            {groups.map((grp) => [
              <tr key={grp}><td colSpan={ps.length + 1} className="pg-h" style={{ paddingTop: 12 }}>{tr(grp)}</td></tr>,
              ...(ATTRIBUTE_GROUPS[grp] as readonly string[]).map((attr) => {
                const xs = ps.map((p) => shown(p, attr)), b = best(xs.map((x) => x.v));
                return <tr key={attr}><th scope="row" className="fd-muted">{tr(attr)}</th>{xs.map((x, k) => cell(x.text, b === k, k))}</tr>;
              }),
            ])}
          </tbody></table>
        </div>
      ) : <p className="hm-note">{tr("Pick players above, or use “Compare” on any player's page.")}</p>}
      <p className="hm-note" style={{ marginBottom: 0 }}>{tr("Up to three players. Attributes are exact for your players and fully scouted ones; otherwise your scouts give a range. The best value in a row is marked ▲ when all are known.")}</p>
    </section>
  );
}

/** Shared axes, selected from the first player's position. Never plot estimated attributes. */
function ComparisonOverview({ g, players, link }: { g: GameState; players: Player[]; link: (p: Player) => JSX.Element }) {
  const axes = POSITION_WEIGHTS[POS_GROUP[players[0].pos] ?? 'CM'].key;
  const fullyKnown = (p: Player) => p.clubId === g.userClubId || knowledgeOf(g, p) >= 100;
  const canPlot = (p: Player) => fullyKnown(p) && axes.every((a) => Number.isFinite(p.attributes[a]));
  const point = (i: number, v: number, label = false) => {
    const angle = i * Math.PI * 2 / axes.length - Math.PI / 2;
    const radius = 80 * Math.max(0, Math.min(label ? 24 : 20, v)) / 20;
    return [120 + Math.cos(angle) * radius, 100 + Math.sin(angle) * radius].map((n) => n.toFixed(2)).join(',');
  };
  const ring = (v: number) => axes.map((_, i) => point(i, v)).join(' ');
  const colors = ['cmp-series--a', 'cmp-series--b', 'cmp-series--c'];
  const eligible = players.filter(canPlot);
  return (
    <div className="cmp-overview">
      <div className="cmp-identities">
        {players.map((p, i) => (
          <article key={p.id} className={'cmp-identity ' + colors[i]}>
            <div className="cmp-identity__head">
              {g.clubs[p.clubId] ? <img src={badgeUrl(g.clubs[p.clubId])} alt="" /> : null}
              <div>{link(p)}<span>{g.clubs[p.clubId]?.name ?? tr("Free agent")} · {p.pos} · {p.age}</span></div>
            </div>
            <dl className="cmp-identity__stats">
              <div><dt>{tr("Apps")}</dt><dd>{p.current.apps}</dd></div>
              <div><dt>{tr("Goals")}</dt><dd>{p.current.goals}</dd></div>
              <div><dt>{tr("Assists")}</dt><dd>{p.current.assists}</dd></div>
              <div><dt>{tr("Average rating")}</dt><dd>{p.current.apps ? avgRating(p).toFixed(2) : '—'}</dd></div>
            </dl>
            <div className="cmp-identity__knowledge"><span>{tr("Known")}</span><strong>{fullyKnown(p) ? 100 : knowledgeOf(g, p)}%</strong></div>
          </article>
        ))}
      </div>
      <section className="cmp-radar-panel">
        <h3 className="pg-h">{tr("Attributes")} · {players[0].pos}</h3>
        {eligible.length ? (
          <div className="cmp-radar-layout">
            <svg className="cmp-radar" viewBox="0 -10 240 220" aria-hidden="true">
              {[5, 10, 15, 20].map((v) => <polygon key={v} points={ring(v)} className="cmp-radar__grid" />)}
              {axes.map((a, i) => <g key={a}><polyline points={`120,100 ${point(i, 20)}`} className="cmp-radar__grid" /><text x={point(i, 24, true).split(',')[0]} y={Number(point(i, 24, true).split(',')[1]) + 4} textAnchor="middle">{i + 1}</text></g>)}
              {players.map((p, i) => canPlot(p) ? <polygon key={p.id} points={axes.map((a, k) => point(k, p.attributes[a])).join(' ')} className={'cmp-radar__shape ' + colors[i]} /> : null)}
            </svg>
            <div className="cmp-radar__key">
              {players.map((p, i) => <div key={p.id} className={'cmp-radar__person ' + colors[i]}><i aria-hidden="true" /><span>{pName(p)}{!canPlot(p) ? ' · ' + tr("Scout him to know") : ''}</span></div>)}
              <ol>{axes.map((a) => <li key={a}>{tr(a)}</li>)}</ol>
            </div>
          </div>
        ) : <p className="hm-note">{tr("Scout him to know")}</p>}
      </section>
    </div>
  );
}
