import { pName } from '../engine/namesakes';
import { ManagerDealsList } from './ManagerDeals';
import { withSquadIndex } from '../engine/index';
import { useDeferredValue, useMemo, useState } from 'react';
import { FD } from '../ds';
import { leagueScale } from '../engine/game';
import { askingPrice, clubName, knowledgeOf, seenRange, toggleShortlist, windowLabel, windowOpen } from '../engine/transfers';
import { FREE_AGENT, type GameState, type Player } from '../engine/types';
import { fromCur, toCur } from '../store';
import type { Screen } from './shared';
import { nationName } from '../engine/nations';
import type { SearchFilters } from '../engine/search';
import { tr } from '../i18n';
import { AgentsCard } from './Agents';
import { badgeUrl } from './badge';
import MetricCard from '../components/ui/MetricCard';
import { MAX_SCOUTING } from '../engine/transfers';

const POSITIONS = ['All', 'GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];

export function WindowBanner({ g }: { g: GameState }) {
  const open = windowOpen(g);
  return <p className={open ? 'tr-window tr-window--open' : 'tr-window'} role="status"><FD.Icon name="transfers" size={16} /> {windowLabel(g)}</p>;
}

export function PlayerRow({ g, p, go, children }: { g: GameState; p: Player; go: (s: Screen, id?: string) => void; children?: React.ReactNode }) {
  const scale = leagueScale(g);
  const k = knowledgeOf(g, p);
  const ab = seenRange(p.ability, k), pot = seenRange(Math.max(p.potential, p.ability), k, p.ability);
  const star = (r: [number, number]) => [FD.starScore(r[0], scale), FD.starScore(r[1], scale)];
  return (
    <tr className="fx-click" onClick={() => go('player', p.id)}>
      <td><button type="button" className="pg-link recruit-player" onClick={(e) => { e.stopPropagation(); go('player', p.id); }}><strong>{pName(p)}</strong></button>{g.shortlist.includes(p.id) ? <span className="fd-tag fd-tag--gold" style={{ marginLeft: 6 }}>{tr("Shortlist")}</span> : null}</td>
      <td className="fd-muted"><span className="club-cell">{g.clubs[p.clubId] ? <img className="club-badge" src={badgeUrl(g.clubs[p.clubId])} alt="" loading="lazy" /> : null}{clubName(g, p.clubId)}</span></td>
      <td><span className="fd-pos">{p.pos}</span></td>
      <td className="fd-num">{p.age}</td>
      <td><FD.StarRating range={star(ab)} size={14} /></td>
      <td><FD.StarRating range={star(pot)} potential size={14} /></td>
      <td className="fd-num"><span className="recruit-knowledge"><span className="recruit-knowledge__track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, k))}%` }} /></span><span>{k}%</span></span></td>
      <td className="fd-num">{p.clubId === FREE_AGENT ? <span className="fd-ok">{tr("Free")}</span> : <FD.Money amount={toCur(askingPrice(g, p), g.currency)} currency={g.currency} />}</td>
      <td className="fd-num" onClick={(e) => e.stopPropagation()}>{children}</td>
    </tr>
  );
}

export function PlayerTable({ children }: { children: React.ReactNode }) {
  return (
    <div className="fd-table-wrap">
      <table className="fd-table recruit-table">
        <thead><tr>{['Player', 'Club', 'Pos', 'Age', 'Ability', 'Potential', 'Known', 'Asking price', ''].map((c, i) => <th key={i} scope="col" className={i === 3 || i >= 6 ? 'fd-num' : undefined}><span className="fd-th">{tr(c)}</span></th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

const SORTS: Array<[SearchFilters['sort'], string]> = [['value', 'Market value'], ['stars', 'Ability (as known)'], ['price', 'Asking price'], ['age', 'Youngest'], ['contract', 'Contract ending'], ['name', 'Name']];
const DEFAULTS = (budget: number): SearchFilters => ({ pos: 'All', minAge: 15, maxAge: 40, maxPrice: budget, minStars: 0, league: 'all', nation: 'all', expiring: false, freeOnly: false, scouted: false, name: '', sort: 'value' });
let kept: SearchFilters | null = null; // the last search, kept while the game is open (Back returns to it)

/** Searches every player in the world. Ability filters and sorting use what your scouts know (the low end of
    the estimated range), so unscouted players' hidden ability never leaks. */
export function searchPlayers(g: GameState, f: SearchFilters, limit: number) {
  const scale = leagueScale(g);
  const knownStars = (p: Player) => FD.starScore(seenRange(p.ability, knowledgeOf(g, p))[0], scale);
  const priceCap = f.maxPrice >= 1e12 ? Infinity : fromCur(f.maxPrice, g.currency);
  const needle = f.name.trim().toLowerCase();
  return withSquadIndex(g, () => {
    const prices = new Map<string, number>();
    const price = (p: Player) => {
      const cached = prices.get(p.id);
      if (cached !== undefined) return cached;
      const v = askingPrice(g, p);
      prices.set(p.id, v);
      return v;
    };
    const list = Object.values(g.players).filter((p) => {
      if (p.clubId === g.userClubId || p.squad !== 'First team' || p.id.startsWith('nt-')) return false;
      if (f.pos !== 'All' && p.pos !== f.pos) return false;
      if (p.age < f.minAge || p.age > f.maxAge) return false;
      if (f.freeOnly && p.clubId !== FREE_AGENT) return false;
      if (f.expiring && !(p.contractEnd <= g.year)) return false;
      if (f.nation !== 'all' && p.nationality !== f.nation) return false;
      if (f.league !== 'all' && g.clubs[p.clubId]?.league !== f.league) return false;
      if (f.scouted && knowledgeOf(g, p) < 100) return false;
      if (needle && !p.name.toLowerCase().includes(needle)) return false;
      if (f.minStars && knownStars(p) < f.minStars) return false;
      return priceCap === Infinity || price(p) <= priceCap;
    });
    const key: Record<SearchFilters['sort'], (p: Player) => number | string> = {
      value: (p) => -p.value, price, age: (p) => p.age, stars: (p) => -knownStars(p), contract: (p) => p.contractEnd, name: (p) => p.name,
    };
    const k = key[f.sort];
    // Compute expensive sort keys once, not twice per comparison.
    const ranked = list.map((p) => ({ p, key: k(p) }));
    ranked.sort((a, b) => typeof a.key === 'string' ? a.key.localeCompare(String(b.key)) : a.key - (b.key as number) || b.p.value - a.p.value);
    return { total: ranked.length, rows: ranked.slice(0, limit).map(({ p }) => p) };
  });
}

export default function Transfers({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const [f, setF] = useState<SearchFilters>(() => kept ?? DEFAULTS(toCur(g.clubs[g.userClubId].transferBudget, g.currency)));
  const [limit, setLimit] = useState(40);
  const set = (c: Partial<SearchFilters>) => setF((o) => { const n = { ...o, ...c }; kept = n; setLimit(40); return n; });
  const deferredFilters = useDeferredValue(f);
  const ranked = useMemo(() => searchPlayers(g, deferredFilters, Infinity), [g, deferredFilters]);
  const results = useMemo(() => ({ total: ranked.total, rows: ranked.rows.slice(0, limit) }), [ranked, limit]);
  const [saveName, setSaveName] = useState('');
  const leagues = g.world.leagues.slice().sort((a, b) => a.country.localeCompare(b.country) || a.tier - b.tier);
  const nations = useMemo(() => [...new Set(Object.values(g.players).filter((p) => p.squad === 'First team').map((p) => p.nationality))].sort((a, b) => nationName(a).localeCompare(nationName(b))), [g.players]);
  const club = g.clubs[g.userClubId];
  const open = windowOpen(g);
  const [view, setView] = useState<'market' | 'news'>('market');
  const seg = (
    <div className="fd-seg" role="tablist" aria-label={tr("Transfers view")}>
      {([['market', 'Player search'], ['news', 'Transfer news']] as const).map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={view === k} className={'fd-seg__opt' + (view === k ? ' is-on' : '')} onClick={() => setView(k)}>{tr(l)}</button>
      ))}
    </div>
  );
  if (view === 'news') return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}><div><h1 className="pg-title">{tr("Transfers")}</h1><p className="pg-sub">{tr("Rumours before each window, and every deal from 1M.")}</p></div>{seg}</div>
      <ManagerDealsList g={g} />
      <TransferNews g={g} go={go} />
    </div>
  );
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Transfers")}</h1><p className="pg-sub">{tr("Transfer budget ")}<FD.Money amount={toCur(club.transferBudget, g.currency)} currency={g.currency} />{tr(" · Search every player in the world. Stars for other clubs' players are estimates until they're scouted.")}</p></div>
        <span className="pg-row">{seg}<FD.Button variant="secondary" icon="scouting" onClick={() => go('scouting')}>{tr("Shortlist and scouting")}</FD.Button></span>
      </div>
      <WindowBanner g={g} />
      <div className="recruit-metrics">
        <MetricCard label={tr("Transfer budget")} value={<FD.Money amount={toCur(club.transferBudget, g.currency)} currency={g.currency} />} tone="teal" />
        <MetricCard label={tr("Shortlist")} value={g.shortlist.filter((id) => g.players[id] && g.players[id].clubId !== g.userClubId).length} onClick={() => go('scouting')} />
        <MetricCard label={tr("Scouting")} value={`${g.scouting.filter((id) => g.players[id]).length}/${MAX_SCOUTING}`} onClick={() => go('scouting')} />
      </div>
      <section className="tr-filters pg-card recruit-filters" aria-label={tr("Search filters")}>
        <h2 className="pg-h recruit-filters__heading">{tr("Search filters")}</h2>
        <FD.Field label={tr("Position")}><FD.Select value={f.pos} options={POSITIONS} onChange={(v: string) => set({ pos: v })} label={tr("Position")} /></FD.Field>
        <FD.Field label={tr("Age from")}><FD.NumberInput value={f.minAge} min={15} max={40} onChange={(v: number) => set({ minAge: v })} label={tr("Minimum age")} /></FD.Field>
        <FD.Field label={tr("to")}><FD.NumberInput value={f.maxAge} min={15} max={40} onChange={(v: number) => set({ maxAge: v })} label={tr("Maximum age")} /></FD.Field>
        <FD.Field label={tr("Max asking price")}><FD.MoneyInput value={f.maxPrice} onChange={(v: number) => set({ maxPrice: v })} currency={g.currency} label={tr("Maximum asking price")} /></FD.Field>
        <FD.Field label={tr("Ability at least")}>
          <select className="fd-input" value={f.minStars} aria-label={tr("Minimum ability in stars")} onChange={(e) => set({ minStars: Number(e.target.value) })}>
            {[0, 1, 2, 2.5, 3, 3.5, 4, 4.5].map((v) => <option key={v} value={v}>{v ? `${v} stars` : tr("Any")}</option>)}
          </select>
        </FD.Field>
        <FD.Field label={tr("League")}>
          <select className="fd-input" value={f.league} aria-label={tr("League")} onChange={(e) => set({ league: e.target.value })}>
            <option value="all">{tr("Any league")}</option>
            {leagues.map((l) => <option key={l.id} value={l.id}>{l.name} ({g.world.countries.find((x) => x.id === l.country)?.name ?? nationName(l.country)})</option>)}
          </select>
        </FD.Field>
        <FD.Field label={tr("Nationality")}>
          <select className="fd-input" value={f.nation} aria-label={tr("Nationality")} onChange={(e) => set({ nation: e.target.value })}>
            <option value="all">{tr("Any")}</option>
            {nations.map((n) => <option key={n} value={n}>{nationName(n)}</option>)}
          </select>
        </FD.Field>
        <FD.Field label={tr("Name")}><div className="fd-input"><input value={f.name} onChange={(e) => set({ name: e.target.value })} placeholder={tr("Search")} aria-label={tr("Player name")} /></div></FD.Field>
        <FD.Field label={tr("Sort by")}>
          <select className="fd-input" value={f.sort} aria-label={tr("Sort by")} onChange={(e) => set({ sort: e.target.value as SearchFilters['sort'] })}>
            {SORTS.map(([k, l]) => <option key={k} value={k}>{tr(l)}</option>)}
          </select>
        </FD.Field>
        <div className="tr-checks">
          <label className="tr-check"><input type="checkbox" checked={f.expiring} onChange={(e) => set({ expiring: e.target.checked })} />{tr(" Contract ends this season")}</label>
          <label className="tr-check"><input type="checkbox" checked={f.freeOnly} onChange={(e) => set({ freeOnly: e.target.checked })} />{tr(" Free agents only")}</label>
          <label className="tr-check"><input type="checkbox" checked={f.scouted} onChange={(e) => set({ scouted: e.target.checked })} />{tr(" Fully scouted only")}</label>
          <button type="button" className="pg-link" onClick={() => set(DEFAULTS(toCur(g.clubs[g.userClubId].transferBudget, g.currency)))}>{tr("Clear filters")}</button>
        </div>
      </section>
      <section className="tr-saved" aria-label={tr("Saved searches")}>
        {(g.savedSearches ?? []).map((s) => (
          <span key={s.name} className="fd-chip tr-saved__chip">
            <button type="button" className="pg-link" onClick={() => set(s.filters)}>{s.name}</button>
            <button type="button" className="tr-saved__x" aria-label={tr("Delete saved search {0}", { 0: s.name })} onClick={() => update((d) => { d.savedSearches = (d.savedSearches ?? []).filter((x) => x.name !== s.name); })}>×</button>
          </span>
        ))}
        <form className="tr-saved__form" onSubmit={(e) => { e.preventDefault(); const n = saveName.trim(); if (!n) return; update((d) => { d.savedSearches = [...(d.savedSearches ?? []).filter((x) => x.name !== n), { name: n, filters: f }].slice(-8); }); setSaveName(''); }}>
          <input className="fd-input" value={saveName} onChange={(e) => setSaveName(e.target.value)} placeholder={tr("Name this search")} aria-label={tr("Name this search")} maxLength={30} />
          <FD.Button size="sm" variant="secondary" type="submit" disabled={!saveName.trim()}>{tr("Save search")}</FD.Button>
        </form>
      </section>
      <p className="recruit-results hm-note" role="status" aria-busy={deferredFilters !== f}><strong>{results.total}</strong> {results.total === 1 ? tr("player matches") : tr("players match")}{results.total > results.rows.length ? `, showing ${results.rows.length}` : ''}.</p>
      {results.rows.length ? (
        <PlayerTable>
          {results.rows.map((p) => (
            <PlayerRow key={p.id} g={g} p={p} go={go}>
              <span className="pg-row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                <FD.Button size="sm" variant="ghost" onClick={() => update((d) => toggleShortlist(d, p.id))}>{g.shortlist.includes(p.id) ? tr("Unlist") : tr("Shortlist")}</FD.Button>
                <FD.Button size="sm" variant="secondary" disabled={!open} onClick={() => go('offer', p.id)}>{tr("Offer")}</FD.Button>
              </span>
            </PlayerRow>
          ))}
        </PlayerTable>
      ) : <div className="pg-card pg-empty">{tr("No players match these filters.")}</div>}
      {results.total > results.rows.length ? <FD.Button variant="secondary" onClick={() => setLimit((n) => n + 60)}>{tr("Show more")}</FD.Button> : null}
    </div>
  );
}

const HEAT = ['', 'Early interest', 'Talks under way', 'Close to a deal'];

/** Rumours for the next window and the latest deals worldwide (yours highlighted). */
function TransferNews({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const rumours = (g.rumours ?? []).slice().sort((a, b) => b.heat - a.heat || (g.clubs[b.toId]?.reputation ?? 0) - (g.clubs[a.toId]?.reputation ?? 0));
  const [local, setLocal] = useState(false);
  const league = g.clubs[g.userClubId].league;
  const inLeague = (id?: string) => !!id && g.clubs[id]?.league === league;
  // newest season first, then the biggest fees
  const deals = (g.records?.deals ?? []).filter((d) => !local || inLeague(d.fromId) || inLeague(d.toId))
    .slice().sort((a, b) => b.season.localeCompare(a.season) || b.fee - a.fee);
  const money = (n: number) => FD.formatMoney(toCur(n, g.currency), g.currency);
  const clubLink = (id: string | undefined, name: string) => (id && g.clubs[id] ? <button type="button" className="pg-link club-name" onClick={() => go('club', id)}>{id === g.userClubId ? <strong className="fd-gold">{name}</strong> : name}</button> : name);
  const playerLink = (id: string | undefined, name: string) => (id && g.players[id] ? <button type="button" className="pg-link club-name" onClick={() => go('player', id)}><strong>{name}</strong></button> : <strong>{name}</strong>);
  return (
    <>
      <AgentsCard g={g} />
      <section className="pg-card">
        <h2 className="pg-h">{tr("Rumours")}</h2>
        {rumours.length ? (
          <div className="mg-scroll"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("From")}</th><th>{tr("To")}</th><th>{tr("Window")}</th><th>{tr("Status")}</th></tr></thead><tbody>
            {rumours.map((r) => (
              <tr key={r.playerId + r.toId}>
                <td>{playerLink(r.playerId, r.name)}</td><td>{clubLink(r.fromId, g.clubs[r.fromId]?.name ?? '?')}</td><td>{clubLink(r.toId, g.clubs[r.toId]?.name ?? '?')}</td>
                <td className="fd-muted">{r.window}</td><td><span className={'heat heat--' + r.heat}>{HEAT[r.heat]}</span></td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <p className="hm-note" style={{ margin: 0 }}>{tr("The rumour mill starts a few weeks before each window (before January, and late in the season for the summer).")}</p>}
      </section>
      <section className="pg-card">
        <div className="aw-head"><h2 className="pg-h" style={{ margin: 0 }}>{tr("Latest deals")}</h2>
          <label className="tr-check"><input type="checkbox" checked={local} onChange={(e) => setLocal(e.target.checked)} />{tr(" Your league only")}</label></div>
        {deals.length ? (
          <div className="mg-scroll"><table className="fd-mini"><thead><tr><th>{tr("Player")}</th><th>{tr("From")}</th><th>{tr("To")}</th><th>{tr("Season")}</th><th className="fd-num">{tr("Fee")}</th></tr></thead><tbody>
            {deals.slice(0, 50).map((d, i) => (
              <tr key={i}>
                <td>{playerLink(d.playerId, d.name)}{d.rumoured ? <span className="fd-muted">{tr(" · as rumoured")}</span> : null}</td>
                <td>{clubLink(d.fromId, d.from)}</td><td>{clubLink(d.toId, d.to)}</td><td className="fd-muted">{d.season}</td><td className="fd-num">{money(d.fee)}</td>
              </tr>
            ))}
          </tbody></table></div>
        ) : <p className="hm-note" style={{ margin: 0 }}>{tr("No deals yet. The big ones happen in the summer and in January.")}</p>}
      </section>
    </>
  );
}
