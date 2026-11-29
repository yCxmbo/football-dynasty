import { useState } from 'react';
import { FD } from '../ds';
import { formatDate } from '../engine/fixtures';
import { facilitiesOf, NEW_GROUND_MAX, NEW_GROUND_MIN, NEW_GROUND_SEASONS, newGroundCost, newGroundVerdict, startNewGround } from '../engine/facilities';
import { expectedGate, nextHomeGame, priceFor, setMatchPrice, TIERS, type MatchPrice } from '../engine/matchday';
import { derbyName } from '../engine/rivalries';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';
import { toCur } from '../store';

const pct = (a: number, b: number) => Math.round((a / Math.max(1, b)) * 100);

/** Home: your next home game, its ticket price, and the crowd and gate to expect. */
export function MatchdayCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const f = nextHomeGame(g);
  if (!f) return null;
  const opp = g.clubs[f.awayId], price = priceFor(g, f.id), cur = g.currency;
  const gate = expectedGate(g, f);
  const derby = derbyName(g, f.homeId, f.awayId);
  return (
    <section className="pg-card md-card" aria-labelledby="md-h">
      <h2 className="pg-h" id="md-h" style={{ margin: 0 }}>{tr('Matchday · {0}', { 0: opp?.name ?? '' })}</h2>
      <p className="hm-note" style={{ margin: '4px 0 8px' }}>{formatDate(f.date)}{derby ? ` · ${derby}` : ''} · {tr('Expected crowd {0} of {1} ({2}%)', { 0: gate.crowd.toLocaleString(), 1: gate.capacity.toLocaleString(), 2: pct(gate.crowd, gate.capacity) })} · {tr('gate')} <FD.Money amount={toCur(gate.income, cur)} currency={cur} /></p>
      <div className="fd-seg md-prices" role="radiogroup" aria-label={tr('Ticket price for this game')}>
        {TIERS.map((t) => <button key={t.id} type="button" role="radio" aria-checked={price === t.id} title={tr(t.desc)} className={'fd-seg__opt' + (price === t.id ? ' is-on' : '')} onClick={() => update((d) => setMatchPrice(d, f.id, t.id as MatchPrice))}>{tr(t.label)}</button>)}
      </div>
      <p className="hm-note" style={{ margin: '8px 0 0' }}>{tr(TIERS.find((t) => t.id === price)!.desc)} {gate.demand > gate.capacity ? tr('About {0} wanted tickets.', { 0: gate.demand.toLocaleString() }) : ''}</p>
    </section>
  );
}

/** Finances: this season's home crowds. */
export function Attendances({ g }: { g: GameState }) {
  const games = g.fixtures.filter((f) => f.homeId === g.userClubId && f.gate).sort((a, b) => a.matchday - b.matchday);
  const cur = g.currency;
  if (!games.length) return <section className="pg-card"><h2 className="pg-h">{tr('Home crowds')}</h2><p className="hm-note" style={{ margin: 0 }}>{tr('Your home games this season appear here.')}</p></section>;
  const avg = Math.round(games.reduce((a, f) => a + f.gate!.crowd, 0) / games.length);
  const gate = games.reduce((a, f) => a + f.gate!.income, 0);
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr('Home crowds')}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr('Average {0} ({1}% full) over {2} games · gate', { 0: avg.toLocaleString(), 1: pct(avg, games[games.length - 1].gate!.capacity), 2: games.length })} <FD.Money amount={toCur(gate, cur)} currency={cur} /></p>
      <div className="cr-wrap">
        <table className="fd-mini md-table">
          <thead><tr><th>{tr('Date')}</th><th>{tr('Opponent')}</th><th className="fd-num">{tr('Crowd')}</th><th>{tr('Full')}</th><th className="fd-num">{tr('Gate')}</th></tr></thead>
          <tbody>{games.map((f) => {
            const p = pct(f.gate!.crowd, f.gate!.capacity);
            return (
              <tr key={f.id}>
                <td className="fd-muted">{formatDate(f.date)}</td>
                <td>{g.clubs[f.awayId]?.name}</td>
                <td className="fd-num">{f.gate!.crowd.toLocaleString()}</td>
                <td><span className="md-meter" role="img" aria-label={tr('{0}% full', { 0: p })}><span style={{ width: `${p}%` }} /></span> <span className="fd-muted">{p}%</span></td>
                <td className="fd-num"><FD.Money amount={toCur(f.gate!.income, cur)} currency={cur} /></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
    </section>
  );
}

/** Facilities: build a new ground over three seasons. */
export function NewGroundCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const c = g.clubs[g.userClubId], f = facilitiesOf(g, c.id), cur = g.currency;
  const options = Array.from({ length: (NEW_GROUND_MAX - NEW_GROUND_MIN) / 5000 + 1 }, (_, i) => NEW_GROUND_MIN + i * 5000).filter((n) => n >= c.capacity + 5000);
  const [seats, setSeats] = useState(options[Math.min(2, options.length - 1)] ?? NEW_GROUND_MAX);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');
  const pr = f.project;
  if (pr) {
    const done = Math.min(NEW_GROUND_SEASONS, g.year - pr.start);
    return (
      <section className="pg-card fac-card">
        <h2 className="pg-h" style={{ margin: 0 }}>{tr('New ground: {0}', { 0: pr.name })}</h2>
        <p style={{ margin: 0 }}><strong>{tr('{0} seats', { 0: pr.seats.toLocaleString() })}</strong> · {tr('opens for {0}', { 0: `${pr.ready}/${String(pr.ready + 1).slice(2)}` })}</p>
        <span className="md-meter md-meter--wide" role="img" aria-label={tr('{0} of {1} seasons built', { 0: done, 1: NEW_GROUND_SEASONS })}><span style={{ width: `${(done / NEW_GROUND_SEASONS) * 100}%` }} /></span>
        <p className="hm-note" style={{ margin: 0 }}>{tr('Paid so far')} <FD.Money amount={toCur(pr.paid, cur)} currency={cur} /> {tr('of')} <FD.Money amount={toCur(pr.cost, cur)} currency={cur} />. {tr('A third is paid each summer until it opens.')}</p>
      </section>
    );
  }
  if (!options.length) return null;
  const cost = newGroundCost(c, seats), verdict = newGroundVerdict(g, seats);
  return (
    <section className="pg-card fac-card">
      <h2 className="pg-h" style={{ margin: 0 }}>{tr('A new ground')}</h2>
      <p className="hm-note" style={{ margin: 0 }}>{tr('Move to a bigger, modern ground. It takes three seasons to build; a third of the cost is due now and a third in each of the next two summers. The board has to agree.')}</p>
      <div className="pg-row" style={{ flexWrap: 'wrap', gap: 8, alignItems: 'flex-end' }}>
        <label className="ed-field"><span className="fd-label">{tr('Seats')}</span><select className="fd-input" value={seats} onChange={(e) => setSeats(Number(e.target.value))}>{options.map((n) => <option key={n} value={n}>{n.toLocaleString()}</option>)}</select></label>
        <label className="ed-field" style={{ flex: '1 1 200px', maxWidth: 360 }}><span className="fd-label">{tr('Name')}</span><input className="fd-input" value={name} maxLength={40} placeholder={tr('New {0}', { 0: c.stadium ?? 'Stadium' })} onChange={(e) => setName(e.target.value)} /></label>
      </div>
      <p style={{ margin: 0 }}>{tr('Cost')} <strong><FD.Money amount={toCur(cost, cur)} currency={cur} /></strong> · {tr('due now')} <FD.Money amount={toCur(Math.round(cost / 3), cur)} currency={cur} /></p>
      {verdict ? <p className="fd-warn" style={{ margin: 0 }}>{verdict}</p> : null}
      {msg ? <p className="fd-warn" role="status" style={{ margin: 0 }}>{msg}</p> : null}
      <div><FD.Button disabled={!!verdict} onClick={() => { const e = startNewGround(structuredClone(g), seats, name); if (e) { setMsg(e); return; } update((d) => { startNewGround(d, seats, name); }); setMsg(''); }}>{tr('Ask the board to build it')}</FD.Button></div>
    </section>
  );
}
