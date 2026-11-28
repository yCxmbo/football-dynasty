import { useState } from 'react';
import { FD } from '../ds';
import { dealsOf, debt, KIND_LABEL, loanLimit, loanRate, loansOf, offers, repayEarly, signDeal, stadiumName, takeLoan } from '../engine/sponsors';
import type { GameState } from '../engine/types';
import { fromCur, toCur } from '../store';

/** Sponsorship deals (current and offered) and bank loans. */
export default function Sponsors({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const cur = g.currency;
  const m = (v: number) => FD.formatMoney(toCur(v, cur), cur);
  const [amount, setAmount] = useState(() => toCur(Math.min(loanLimit(g), 20_000_000), cur));
  const [seasons, setSeasons] = useState(3);
  const [msg, setMsg] = useState('');
  const deals = dealsOf(g), on = offers(g), loans = loansOf(g);
  const act = (fn: (d: GameState) => string | null) => { const e = fn(structuredClone(g)); if (e) { setMsg(e); return; } setMsg(''); update((d) => { fn(d); }); };
  const limit = loanLimit(g), rate = loanRate(g);
  return (
    <section className="pg-card" aria-labelledby="sp-h">
      <h2 className="pg-h" id="sp-h">Sponsors and the bank</h2>
      <div className="spn-grid">
        <div>
          <span className="fd-label">Your deals</span>
          {deals.length ? <ul className="sv-list">{deals.map((d) => (
            <li key={d.id}><span className="sv-list__main"><strong>{d.brand}</strong><span className="fd-muted">{KIND_LABEL[d.kind]} · {m(d.perYear)} a year · +{m(d.bonus)} if the target is met · until {d.from + d.seasons}/{String((d.from + d.seasons + 1) % 100).padStart(2, '0')}</span></span></li>
          ))}</ul> : <p className="hm-note">No deals signed: the club earns the standard sponsorship rate. Each kind you don't sign keeps paying its share of it.</p>}
          {stadiumName(g) ? <p className="hm-note">Your ground is now called the <strong>{stadiumName(g)}</strong>.</p> : null}
          <span className="fd-label" style={{ display: 'block', marginTop: 10 }}>Offers this season</span>
          {on.length ? <ul className="sv-list">{on.map((o) => (
            <li key={o.id}>
              <span className="sv-list__main"><strong>{o.brand}</strong><span className="fd-muted">{KIND_LABEL[o.kind]} · {m(o.perYear)} a year for {o.seasons} {o.seasons === 1 ? 'season' : 'seasons'} · bonus {m(o.bonus)}</span></span>
              <FD.Button size="sm" variant="secondary" onClick={() => act((d) => signDeal(d, o.id))}>Sign</FD.Button>
            </li>
          ))}</ul> : <p className="hm-note">Every deal is signed. New offers come when one is about to end.</p>}
        </div>
        <div>
          <span className="fd-label">The bank</span>
          <p className="hm-note" style={{ marginTop: 4 }}>Borrow up to {m(limit)} at {(rate * 100).toFixed(1)}% a year, repaid weekly. 80% goes into your transfer budget. Heavy debt worries the board.</p>
          <div className="spn-loan">
            <FD.Field label="Borrow"><FD.MoneyInput value={amount} onChange={setAmount} currency={cur} label="Amount to borrow" /></FD.Field>
            <FD.Field label="Over"><select className="fd-input" value={seasons} aria-label="Repay over" onChange={(e) => setSeasons(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'season' : 'seasons'}</option>)}</select></FD.Field>
            <FD.Button variant="secondary" disabled={!limit} onClick={() => { if (window.confirm(`Borrow ${m(fromCur(amount, cur))} over ${seasons} seasons? You'll repay about ${m(Math.round(fromCur(amount, cur) * (1 + rate * seasons)))} in total.`)) act((d) => takeLoan(d, fromCur(amount, cur), seasons)); }}>Take the loan</FD.Button>
          </div>
          {loans.length ? <ul className="sv-list" style={{ marginTop: 10 }}>{loans.map((l) => (
            <li key={l.id}><span className="sv-list__main"><strong>{m(l.left)} still owed</strong><span className="fd-muted">borrowed {m(l.amount)} · {m(l.perWeek)} a week · until {l.until}/{String((l.until + 1) % 100).padStart(2, '0')}</span></span>
              <FD.Button size="sm" variant="ghost" onClick={() => act((d) => repayEarly(d, l.id))}>Repay now</FD.Button></li>
          ))}</ul> : null}
          {debt(g) ? <p className="hm-note">Total debt: <strong>{m(debt(g))}</strong></p> : null}
        </div>
      </div>
      {msg ? <p className="fd-warn" role="status">{msg}</p> : null}
    </section>
  );
}
