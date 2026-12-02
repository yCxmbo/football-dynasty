import { pName } from '../engine/namesakes';
import type React from 'react';
import { useState } from 'react';
import { FD } from '../ds';
import { compInfo, leagueDef, leagueTableOf, leaguesOf, roundsOf, tableOf, zoneTable } from '../engine/competitions';
import type { CompId, GameState } from '../engine/types';
import { seasonLabel } from '../engine/types';
import { badgeUrl } from './badge';
import { seasonLabel as label } from '../engine/types';
import { zonesFor } from './comp-ui';
import { YouthLeagueTable } from './YouthLeagues';
import { ensureCoefficients, movableRegions, movement, seasonPoints, SEASONS, total } from '../engine/coefficients';
import type { Screen } from './shared';
import { tr } from '../i18n';

/** A club name that opens the club's page (without triggering the row's own click). */
function ClubName({ g, id, go }: { g: GameState; id: string; go: (s: Screen, id?: string) => void }) {
  return <button type="button" className="pg-link club-name" onClick={(e) => { e.stopPropagation(); go('club', id); }}>{g.clubs[id].name}</button>;
}

/** League tables render names as text: a click on a row opens that club. */
function clubFromRow(g: GameState, go: (s: Screen, id?: string) => void) {
  return (e: React.MouseEvent) => {
    const name = (e.target as HTMLElement).closest('tr')?.querySelector('.fd-league__club')?.textContent;
    const c = name ? Object.values(g.clubs).find((x) => x.name === name) : undefined;
    if (c) go('club', c.id);
  };
}

function Ties({ g, comp, go }: { g: GameState; comp: CompId; go: (s: Screen, id?: string) => void }) {
  const c = compInfo(g, comp);
  const rounds = (c.rounds ?? []).filter((r) => !r.startsWith('Group') && !r.startsWith('League phase'));
  const fx = g.fixtures.filter((f) => f.comp === comp && !f.round.startsWith('Group') && !f.round.startsWith('League phase'));
  const shown = rounds.filter((r) => fx.some((f) => f.round === r)).reverse();
  const winner = g.cups[comp]?.winner;
  const champion = winner ? g.clubs[winner] : undefined;
  if (!shown.length) return <div className="pg-card pg-empty">{tr("No knockout ties drawn yet in the ")}{c.name}.</div>;
  return (
    <div className="pg-stack comp-knockout" style={{ gap: 16 }}>
      {champion ? <div className="comp-champion"><FD.Icon name="trophy" size={28} /><img src={badgeUrl(champion)} alt="" /><div><span>{c.name} · {tr("Winners")}</span><strong><ClubName g={g} id={champion.id} go={go} /></strong></div></div> : null}
      <div className="comp-rounds" aria-label={tr("Knockout stage")}>
        {shown.slice().reverse().map((r) => { const ties = fx.filter((f) => f.round === r); return <div className="comp-round" key={r}><strong>{r}</strong><span>{ties.filter((f) => f.result).length}/{ties.length}</span><span className="comp-round__track" aria-hidden="true"><span style={{ width: (ties.filter((f) => f.result).length / ties.length * 100) + "%" }} /></span></div>; })}
      </div>
      {shown.map((r) => (
        <section key={r} className="pg-card comp-ties-panel">
          <h2 className="pg-h">{c.name} · {r}</h2>
          <table className="fd-mini cup-ties"><tbody>
            {fx.filter((f) => f.round === r).map((f) => {
              const res = f.result;
              const win = res?.winnerId;
              const mine = f.homeId === g.userClubId || f.awayId === g.userClubId;
              return (
                <tr key={f.id} className={mine ? 'fd-gold' : undefined} onClick={res && mine ? () => go('match', f.id) : undefined} style={res && mine ? { cursor: 'pointer' } : undefined}>
                  <td className="cup-home" style={{ fontWeight: win === f.homeId ? 700 : 400 }}><span className="club-cell club-cell--end"><ClubName g={g} id={f.homeId} go={go} /><img className="club-badge" src={badgeUrl(g.clubs[f.homeId])} alt="" /></span></td>
                  <td className="cup-score">{res && mine ? <button type="button" className="pg-link cup-score-link" aria-label={`${g.clubs[f.homeId].name} ${res.score[0]}–${res.score[1]} ${g.clubs[f.awayId].name} · ${tr("Match")}`} onClick={(e) => { e.stopPropagation(); go('match', f.id); }}>{res.score[0]}–{res.score[1]}</button> : res ? `${res.score[0]}–${res.score[1]}` : 'v'}{res?.pens ? <span className="fd-muted"> ({res.pens[0]}–{res.pens[1]} p)</span> : null}</td>
                  <td style={{ fontWeight: win === f.awayId ? 700 : 400 }}><span className="club-cell"><img className="club-badge" src={badgeUrl(g.clubs[f.awayId])} alt="" /><ClubName g={g} id={f.awayId} go={go} /></span></td>
                  <td className="fd-muted fd-num">{f.neutral ? tr("Neutral venue") : ''}</td>
                </tr>
              );
            })}
          </tbody></table>
        </section>
      ))}
    </div>
  );
}

export default function Table({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const userClub = g.clubs[g.userClubId];
  const countries = g.world.countries.filter((c) => leaguesOf(g, c.id).length);
  const [country, setCountry] = useState(userClub.country);
  const [tab, setTab] = useState<string>(userClub.league ?? leaguesOf(g, country)[0]?.id ?? '');
  const [zview, setZview] = useState<string>('');
  const comps = Object.values(g.comps);
  const local = comps.filter((c) => c.country === country && c.kind !== 'super').sort((a, b) => ['league', 'title', 'playoff', 'cup'].indexOf(a.kind) - ['league', 'title', 'playoff', 'cup'].indexOf(b.kind) || (a.tier ?? 0) - (b.tier ?? 0));
  const continental = comps.filter((c) => c.kind === 'continental').sort((a, b) => (a.rank ?? 1) - (b.rank ?? 1));
  const tabs = [...local, ...continental];
  const rankings = tab === 'rankings';
  const youthTab = tab === 'youth-U21' || tab === 'youth-U18' ? (tab.slice(6) as 'U21' | 'U18') : undefined;
  const showYouth = !!g.youthLeagues && country === userClub.country;
  const active = compInfo(g, tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id ?? '');
  const scorers = (leagueId: string) => Object.values(g.players).filter((p) => p.current.goals > 0 && g.clubs[p.clubId]?.league === leagueId).sort((a, b) => b.current.goals - a.current.goals || a.current.apps - b.current.apps).slice(0, 10);
  let body: JSX.Element;
  if (rankings) body = <Rankings g={g} />;
  else if (youthTab && showYouth) body = <section className="pg-card"><h2 className="pg-h">{youthTab}{tr(" League · ")}{g.world.leagues.find((l) => l.id === g.youthLeagues!.leagueId)?.name}</h2><YouthLeagueTable g={g} level={youthTab} go={go} /></section>;
  else if (active.kind === 'league') {
    const list = scorers(active.id);
    body = (
      <div className="pg-grid2">
        {leagueDef(g, active.id)?.zones && g.zones?.[active.id] ? (() => {
          // Apertura and Clausura: each zone's table in each tournament, and the annual table (relegation, continental places)
          const played = g.fixtures.some((f) => f.comp === active.id && f.result && Number(f.round.replace('Matchday ', '')) > roundsOf(g, active.id) / 2);
          const mine = g.zones![active.id][1].includes(g.userClubId) ? 1 : 0;
          const view = zview || `${played ? 'c' : 'a'}${mine}`;
          const views: Array<[string, string]> = [['a0', tr("Apertura · Zone A")], ['a1', tr("Apertura · Zone B")], ['c0', tr("Clausura · Zone A")], ['c1', tr("Clausura · Zone B")], ['annual', tr("Annual table")]];
          return (
            <div className="pg-stack" style={{ gap: 8 }}>
              <div className="fd-tabs" role="tablist" aria-label={tr("Tables")}>
                {views.map(([k, label]) => <button key={k} type="button" role="tab" aria-selected={view === k} className={'fd-tab' + (view === k ? ' is-on' : '')} onClick={() => setZview(k)}>{label}</button>)}
              </div>
              <div className="lt-click" onClick={clubFromRow(g, go)}>
                {view === 'annual'
                  ? <FD.LeagueTable title={tr("{0} · Annual table", { 0: active.name })} rows={leagueTableOf(g, active.id)} zones={zonesFor(g, active.id)} />
                  : <FD.LeagueTable title={views.find(([k]) => k === view)![1]} rows={zoneTable(g, active.id, view[0] === 'c' ? 1 : 0, view[1] === '1' ? 1 : 0)} zones={{ promotion: 8, promotionLabel: tr("Knockout stage") }} />}
              </div>
            </div>
          );
        })() : <div className="lt-click" onClick={clubFromRow(g, go)}><FD.LeagueTable title={`${active.name} · ${seasonLabel(g.year)}`} rows={leagueTableOf(g, active.id)} zones={zonesFor(g, active.id)} /></div>}
        <div className="pg-stack" style={{ gap: 16 }}>
        <section className="pg-card">
          <h2 className="pg-h">{tr("Top scorers (all competitions)")}</h2>
          {list.length ? (
            <table className="fd-mini">
              <thead><tr><th>{tr("Player")}</th><th>{tr("Club")}</th><th className="fd-num">{tr("Apps")}</th><th className="fd-num">{tr("Gls")}</th></tr></thead>
              <tbody>{list.map((p) => <tr key={p.id} className={p.clubId === g.userClubId ? 'fd-gold' : undefined}><td><button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button></td><td>{g.clubs[p.clubId].short}</td><td className="fd-num">{p.current.apps}</td><td className="fd-num"><strong>{p.current.goals}</strong></td></tr>)}</tbody>
            </table>) : <p className="hm-note">{tr("No goals yet this season.")}</p>}
        </section>
        <Predicted g={g} leagueId={active.id} go={go} />
        </div>
      </div>
    );
  } else if (active.kind === 'continental') {
    const groups = g.groups[active.id] ?? [];
    body = groups.length ? (
      <div className="pg-stack" style={{ gap: 16 }}>
        {active.size === 36 ? (
          <div className="lt-click" onClick={clubFromRow(g, go)}><FD.LeagueTable title={tr("{0} · League phase", { 0: active.name })} rows={tableOf(g, active.id, groups[0], 0)}
            zones={{ promotion: 8, promotionLabel: 'Round of 16', playoff: [9, 24], playoffLabel: 'Knockout play-off', relegation: 12, relegationLabel: 'Out' }} /></div>
        ) : (
          <div className="cc-groups lt-click" onClick={clubFromRow(g, go)}>
            {groups.map((grp, i) => <FD.LeagueTable key={i} compact title={`Group ${'ABCDEFGH'[i]}`} rows={tableOf(g, active.id, grp, i)} zones={{ promotion: 2, promotionLabel: 'Knockout stage' }} />)}
          </div>
        )}
        <Ties g={g} comp={active.id} go={go} />
      </div>
    ) : <div className="pg-card pg-empty">{tr("The ")}{active.name} isn't being played this season (not enough qualified clubs).</div>;
  } else body = <Ties g={g} comp={active.id} go={go} />;
  return (
    <div className="pg-stack competition-page">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Competitions")}</h1><p className="pg-sub">{g.world.name} · {countries.length}{tr(" countries · ")}{g.world.leagues.length} leagues</p></div>
        <FD.Field label={tr("Country")}><FD.Select value={country} label={tr("Country")} options={countries.map((c) => ({ value: c.id, label: c.name }))} onChange={(v: string) => { setCountry(v); setTab(leaguesOf(g, v)[0]?.id ?? ''); }} /></FD.Field>
      </div>
      <div className="fd-tabs comp-tabs" role="tablist" style={{ margin: 0 }}>
        {tabs.map((c) => <button key={c.id} type="button" role="tab" aria-selected={!rankings && !youthTab && active.id === c.id} className={'fd-tab' + (!rankings && !youthTab && active.id === c.id ? ' is-on' : '')} onClick={() => setTab(c.id)}>{c.kind === 'playoff' || c.kind === 'title' ? c.name : c.short}</button>)}
        {showYouth ? (['U21', 'U18'] as const).map((l) => <button key={l} type="button" role="tab" aria-selected={youthTab === l} className={'fd-tab' + (youthTab === l ? ' is-on' : '')} onClick={() => setTab(`youth-${l}`)}>{l}{tr(" League")}</button>) : null}
        {movableRegions(g).length ? <button type="button" role="tab" aria-selected={rankings} className={'fd-tab' + (rankings ? ' is-on' : '')} onClick={() => setTab('rankings')}>{tr("Country rankings")}</button> : null}
      </div>
      {!rankings && !youthTab && active.kind === "league" ? <LeagueOverview g={g} leagueId={active.id} go={go} /> : null}
      {body}
    </div>
  );
}

/** The pundits' pre-season order next to the current table: who is beating the predictions. */
function Predicted({ g, leagueId, go }: { g: GameState; leagueId: string; go: (s: Screen, id?: string) => void }) {
  const pred = g.predictions?.season === label(g.year) ? g.predictions.tables[leagueId] : undefined;
  if (!pred) return null;
  const now = leagueTableOf(g, leagueId).map((r) => r.clubId);
  const started = leagueTableOf(g, leagueId).some((r) => r.p > 0);
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("Pre-season predictions")}</h2>
      <table className="fd-mini"><thead><tr><th className="fd-num">{tr("Tip")}</th><th>{tr("Club")}</th>{started ? <><th className="fd-num">{tr("Now")}</th><th className="fd-num">+/−</th></> : null}</tr></thead><tbody>
        {pred.map((id, i) => {
          const pos = now.indexOf(id) + 1, diff = i + 1 - pos;
          return (
            <tr key={id} className={id === g.userClubId ? 'fd-gold' : undefined}>
              <td className="fd-num fd-muted">{i + 1}</td>
              <td><ClubName g={g} id={id} go={go} /></td>
              {started ? <><td className="fd-num">{pos}</td><td className={'fd-num ' + (diff > 0 ? 'pred-up' : diff < 0 ? 'pred-down' : 'fd-muted')}>{diff > 0 ? `▲${diff}` : diff < 0 ? `▼${-diff}` : '–'}</td></> : null}
            </tr>
          );
        })}
      </tbody></table>
    </section>
  );
}

/** Country coefficients for each top continental competition: the last seasons, this one so far, and the places they earn. */
function Rankings({ g }: { g: GameState }) {
  // old saves have no coefficients yet: show the seeded past without changing the game
  const co = g.coefficients ?? ensureCoefficients({ world: { continental: g.world.continental } } as GameState);
  const now = seasonPoints(g);
  const mine = g.clubs[g.userClubId]?.country;
  const name = (c: string) => g.world.countries.find((k) => k.id === c)?.name ?? c;
  const past = Array.from({ length: SEASONS - 1 }, (_, i) => g.year - (SEASONS - 1) + i);
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <p className="hm-note" style={{ margin: 0 }}>{tr("Clubs earn their country points in continental competitions: 2 for a win, 1 for a draw, 1 for each knockout round reached and 4 more for the trophy, averaged over the clubs it entered. The last five seasons decide the places: at the end of each season the best-ranked country with fewer places than its rank deserves takes a place from a country it has overtaken.")}</p>
      {movableRegions(g).map(({ def, countries }) => {
        const order = [...countries].sort((a, b) => total([...(co[b] ?? []).slice(-(SEASONS - 1)), now[b] ?? 0]) - total([...(co[a] ?? []).slice(-(SEASONS - 1)), now[a] ?? 0]) || (def.places[b] ?? 0) - (def.places[a] ?? 0));
        return (
          <section key={def.id} className="pg-card">
            <h2 className="pg-h">{def.name}</h2>
            <div className="cr-wrap">
              <table className="fd-mini cr-table">
                <caption className="sr-only">{def.name}{tr(": country coefficients and places")}</caption>
                <thead><tr><th className="fd-num">#</th><th>{tr("Country")}</th>{past.map((y) => <th key={y} className="fd-num cr-old">{seasonLabel(y)}</th>)}<th className="fd-num">{seasonLabel(g.year)}{tr(" so far")}</th><th className="fd-num">{tr("Total")}</th><th className="fd-num">{tr("Places")}</th></tr></thead>
                <tbody>
                  {order.map((c, i) => {
                    const h = (co[c] ?? []).slice(-(SEASONS - 1)), mv = movement(g, c);
                    return (
                      <tr key={c} className={c === mine ? 'fd-gold' : undefined}>
                        <td className="fd-num fd-muted">{i + 1}</td>
                        <td>{name(c)}</td>
                        {past.map((y, k) => <td key={y} className="fd-num cr-old">{h[k] !== undefined ? h[k].toFixed(1) : '–'}</td>)}
                        <td className="fd-num">{(now[c] ?? 0).toFixed(1)}</td>
                        <td className="fd-num"><strong>{total([...h, now[c] ?? 0]).toFixed(1)}</strong></td>
                        <td className="fd-num">{def.places[c]}{mv ? <span className={mv === 'up' ? 'pred-up' : 'pred-down'}> {mv === 'up' ? '▲' : '▼'}<span className="sr-only">{mv === 'up' ? tr(" gained a place last season") : tr(" lost a place last season")}</span></span> : null}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
      {g.coefMoves?.length ? <p className="hm-note" style={{ margin: 0 }}>{tr("▲ gained and ▼ lost a place at the last season's turn.")}</p> : null}
    </div>
  );
}

/** Annual standings for leagues with split tournaments; never infer a champion from table position. */
function LeagueOverview({ g, leagueId, go }: { g: GameState; leagueId: string; go: (s: Screen, id?: string) => void }) {
  const rows = leagueTableOf(g, leagueId);
  const leader = rows[0];
  const index = rows.findIndex((r) => r.clubId === g.userClubId);
  const mine = rows[index];
  if (!leader || !rows.some((r) => r.p > 0)) return null;
  const annual = leagueDef(g, leagueId)?.zones;
  return (
    <section className="comp-overview" aria-label={annual ? tr("Annual table") : tr("League")}>
      <article className="pg-card comp-leader">
        <span className="fd-label">{annual ? tr("Annual table") + " · " : ""}{tr("Leader")}</span>
        <div className="comp-leader__identity"><img src={badgeUrl(g.clubs[leader.clubId])} alt="" /><div><strong><ClubName g={g} id={leader.clubId} go={go} /></strong><span>{leader.pts} {tr("Points")} · {leader.p} {tr("Played")}</span></div></div>
      </article>
      {mine ? <article className="pg-card comp-overview__metric"><span className="fd-label">{tr("Your club")} · {annual ? tr("Annual table") : tr("Position")}</span><strong>#{index + 1}</strong><span>{mine.pts} {tr("Points")}</span></article> : null}
      {mine ? <article className="pg-card comp-overview__metric"><span className="fd-label">{tr("Leader")} · {tr("Points")}</span><strong>{leader.pts - mine.pts}</strong><span>{g.clubs[leader.clubId].short} − {g.clubs[mine.clubId].short}</span></article> : null}
    </section>
  );
}
