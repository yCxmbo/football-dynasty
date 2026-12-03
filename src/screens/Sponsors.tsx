import { useState } from 'react';
import { FD } from '../ds';
import { dealsOf, KIND_LABEL, loanLimit, loanRate, loansOf, offers, repayEarly, signDeal, stadiumName, takeLoan, totalDebt } from '../engine/sponsors';
import type { GameState } from '../engine/types';
import { fromCur, toCur } from '../store';
import { tr } from '../i18n';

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
      <h2 className="pg-h" id="sp-h">{tr("Sponsors and the bank")}</h2>
      <div className="spn-grid">
        <div>
          <span className="fd-label">{tr("Your deals")}</span>
          {deals.length ? <ul className="sv-list">{deals.map((d) => (
            <li key={d.id}><span className="sv-list__main"><strong>{d.brand}</strong><span className="fd-muted">{KIND_LABEL[d.kind]} · {m(d.perYear)}{tr(" a year · +")}{m(d.bonus)}{tr(" if the target is met · until ")}{d.from + d.seasons}/{String((d.from + d.seasons + 1) % 100).padStart(2, '0')}</span></span></li>
          ))}</ul> : <p className="hm-note">{tr("No deals signed: the club earns the standard sponsorship rate. Each kind you don't sign keeps paying its share of it.")}</p>}
          {stadiumName(g) ? <p className="hm-note">{tr("Your ground is now called the ")}<strong>{stadiumName(g)}</strong>.</p> : null}
          <span className="fd-label" style={{ display: 'block', marginTop: 10 }}>{tr("Offers this season")}</span>
          {on.length ? <ul className="sv-list">{on.map((o) => (
            <li key={o.id}>
              <span className="sv-list__main"><strong>{o.brand}</strong><span className="fd-muted">{KIND_LABEL[o.kind]} · {m(o.perYear)}{tr(" a year for ")}{o.seasons} {o.seasons === 1 ? 'season' : 'seasons'}{tr(" · bonus ")}{m(o.bonus)}</span></span>
              <FD.Button size="sm" variant="secondary" onClick={() => act((d) => signDeal(d, o.id))}>{tr("Sign")}</FD.Button>
            </li>
          ))}</ul> : <p className="hm-note">{tr("Every deal is signed. New offers come when one is about to end.")}</p>}
        </div>
        <div>
          <span className="fd-label">{tr("The bank")}</span>
          <p className="hm-note" style={{ marginTop: 4 }}>{tr("Borrow up to ")}{m(limit)} at {(rate * 100).toFixed(1)}{tr("% a year, repaid weekly. 80% goes into your transfer budget. Heavy debt worries the board.")}</p>
          <div className="spn-loan">
            <FD.Field label={tr("Borrow")}><FD.MoneyInput value={amount} onChange={setAmount} currency={cur} label={tr("Amount to borrow")} /></FD.Field>
            <FD.Field label={tr("Over")}><select className="fd-input" value={seasons} aria-label={tr("Repay over")} onChange={(e) => setSeasons(Number(e.target.value))}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n} {n === 1 ? 'season' : 'seasons'}</option>)}</select></FD.Field>
            <FD.Button variant="secondary" disabled={!limit} onClick={() => { if (window.confirm(tr("Borrow {0} over {1} seasons? You'll repay about {2} in total.", { 0: m(fromCur(amount, cur)), 1: seasons, 2: m(Math.round(fromCur(amount, cur) * (1 + rate * seasons))) }))) act((d) => takeLoan(d, fromCur(amount, cur), seasons)); }}>{tr("Take the loan")}</FD.Button>
          </div>
          {loans.length ? <ul className="sv-list" style={{ marginTop: 10 }}>{loans.map((l) => (
            <li key={l.id}><span className="sv-list__main"><strong>{m(l.left)}{tr(" still owed")}</strong><span className="fd-muted">borrowed {m(l.amount)} · {m(l.perWeek)}{tr(" a week · until ")}{l.until}/{String((l.until + 1) % 100).padStart(2, '0')}</span></span>
              <FD.Button size="sm" variant="ghost" onClick={() => act((d) => repayEarly(d, l.id))}>{tr("Repay now")}</FD.Button></li>
          ))}</ul> : null}
          {totalDebt(g) ? <p className="hm-note">{tr("Total debt: ")}<strong>{m(totalDebt(g))}</strong></p> : null}
        </div>
      </div>
      {msg ? <p className="fd-warn" role="status">{msg}</p> : null}
    </section>
  );
}
