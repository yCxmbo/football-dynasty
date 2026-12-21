import { clubValuation, valuationRankings, type ValuationMetric } from '../engine/valuation';
import { reportedOwnershipFor } from '../data/real/ownership';
import { ownershipOf, OWNERSHIP_LABELS, incomeExcludingOwnerFunds, ownerFinancing, ownerInvestmentReturn } from '../engine/ownership';
import { ownerRescueOffer, requestOwnerRescue } from '../engine/distress';
import { useState } from 'react';
import { inheritedDebtWeekly, repayInheritedDebt, restructuringOffer, restructureInheritedDebt } from '../engine/inherited-debt';
import { FD } from '../ds';
import { reportedDebtFor } from '../data/real/debt';
import { leagueTable } from '../engine/game';
import { prizeMoney, wageBillOf, cashFlowProjection } from '../engine/finance';
import type { GameState, Ledger } from '../engine/types';
import { seasonLabel } from '../engine/types';
import { fromCur, toCur } from '../store';
import Supporters from './Supporters';
import Sponsors from './Sponsors';
import { clauseLines } from '../engine/deals';
import { tr } from '../i18n';
import { Attendances } from './Matchday';
import { costRatio, strikesOf } from '../engine/rules';
import { abroadFactor, TOURS } from '../engine/friendlies';
import { formatDate } from '../engine/fixtures';
import { dateOf } from '../engine/windows';

const INCOME: Array<[keyof Ledger['income'], string]> = [['gate', 'Gate receipts'], ['tv', 'TV money'], ['sponsorship', 'Sponsorship'], ['merchandise', 'Merchandise'], ['prize', 'Prize money'], ['sales', 'Player sales']];
const FINANCING: Array<[keyof Ledger['income'], string]> = [['ownerRescue', 'Emergency owner contribution'], ['ownerInvestment', 'Owner investment']];
const EXPENSES: Array<[keyof Ledger['expenses'], string]> = [['wages', 'Player wages'], ['staff', 'Staff and upkeep'], ['facilities', 'Building work'], ['transfers', 'Transfer fees'], ['fines', 'Fines'], ['debtPrincipal', 'Inherited debt principal'], ['debtInterest', 'Inherited debt interest']];

function Breakdown({ title, rows, cur }: { title: string; rows: Array<[string, number]>; cur: GameState['currency'] }) {
  const total = rows.reduce((a, [, v]) => a + v, 0);
  return (
    <section className="pg-card fn-list">
      <h2 className="pg-h">{title}</h2>
      {rows.map(([label, v]) => (
        <div key={label} className="fn-row">
          <span>{tr(label)}</span>
          <span className="fd-meter fn-meter" aria-hidden><span className="fd-meter__bar fd-meter__bar--low" style={{ width: total ? (v / total) * 100 + '%' : 0 }} /></span>
          <strong><FD.Money amount={toCur(v, cur)} currency={cur} /></strong>
        </div>
      ))}
      <div className="fn-row fn-total"><span>{tr("Total")}</span><span /><strong><FD.Money amount={toCur(total, cur)} currency={cur} /></strong></div>
    </section>
  );
}

export default function Finances({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const cur = g.currency;
  const club = g.clubs[g.userClubId];
  const rescue = ownerRescueOffer(club);
  const owner = ownershipOf(club);
  const reportedOwner = reportedOwnershipFor(club.id, g.world.source);
  const projection = g.experimentalIndependentRollover && g.independentDomesticSeasons ? cashFlowProjection(g,club.id) : undefined;
  const L = g.ledger;
  const inc = incomeExcludingOwnerFunds(L.income), exp = Object.values(L.expenses).reduce((a, b) => a + b, 0);
  const bill = wageBillOf(g, g.userClubId);
  const usage = club.wageBudget > 0 ? Math.round((bill / club.wageBudget) * 100) : null;
  const start = L.balanceHistory[0] ?? club.balance;
  const pos = leagueTable(g).findIndex((r) => r.clubId === g.userClubId) + 1;
  const tv = g.world.leagues.find((l) => l.id === club.league)?.tv ?? 1_000_000;
  const n = g.world.leagues.find((l) => l.id === club.league) ? Object.values(g.clubs).filter((c) => c.league === club.league).length : 20;
  return (
    <div className="pg-stack finance-page">
      <div className="pg-head" style={{ marginBottom: 0 }}><div><h1 className="pg-title">{tr("Finances")}</h1><p className="pg-sub">{seasonLabel(g.year)} so far. {projection ? tr("Operating costs and commercial income accrue daily; match revenue is booked separately.") : tr("Each matchday counts a share of the year's wages, staff costs and sponsorship; prize money arrives at season end.")}</p></div></div>
      <div className="tg-effects finance-metrics">
        <div className="pg-card"><span className="pg-h">{tr("Balance")}</span><strong className={club.balance < 0 ? 'fd-money--neg' : ''}><FD.Money amount={toCur(club.balance, cur)} currency={cur} /></strong><span className="hm-note">{tr("Season start ")}<FD.Money amount={toCur(start, cur)} currency={cur} /></span></div>
        <div className="pg-card"><span className="pg-h">{tr("Profit this season")}</span><strong><FD.Money amount={toCur(inc - exp, cur)} currency={cur} signed /></strong><span className="hm-note">{tr("before prize money")}</span></div>
        <div className="pg-card"><span className="pg-h">{tr("Transfer budget")}</span><strong><FD.Money amount={toCur(club.transferBudget, cur)} currency={cur} /></strong><span className="hm-note">{tr("60% of sales are added back")}</span></div>
        <div className="pg-card"><span className="pg-h">{tr("Wage budget")}</span><strong><FD.Money amount={toCur(bill, cur)} currency={cur} perWeek />{tr(" of ")}<FD.Money amount={toCur(club.wageBudget, cur)} currency={cur} perWeek /></strong>
          <span className="fd-meter fd-meter--wide"><span className={`fd-meter__bar fd-meter__bar--${usage !== null && usage > 100 ? 'high' : usage !== null && usage > 92 ? 'medium' : 'low'}`} style={{ width: Math.max(0, Math.min(100, usage ?? 0)) + '%' }} /></span><span className="hm-note">{usage === null ? "—" : `${usage}${tr("% used")}`}</span></div>
      </div>
      {projection && <section className="pg-card fn-list">
        <h2 className="pg-h">{tr("Four-week cash-flow projection")}</h2>
        <p className="hm-note">{tr("Current operating rates, known fixtures and scheduled payments. Excludes future draws, new deals and performance bonuses.")}</p>
        <div className="fn-row"><span>{tr("Weekly operating net")}</span><span/><strong><FD.Money amount={toCur(projection.weeklyNet,cur)} currency={cur} signed perWeek/></strong></div>
        <div className="fn-row"><span>{tr("Estimated outgoing repayments")}</span><span/><strong><FD.Money amount={toCur(projection.obligations,cur)} currency={cur}/></strong></div>
        <div className="fn-row"><span>{tr("Scheduled incoming transfers")}</span><span/><strong><FD.Money amount={toCur(projection.incomingTransfers,cur)} currency={cur}/></strong></div>
        <div className="fn-row"><span>{tr("Estimated net match receipts")}</span><span/><strong><FD.Money amount={toCur(projection.matchReceipts,cur)} currency={cur}/></strong></div>
        <div className="fn-row"><span>{tr("Lowest projected balance")} {projection.lowestBalanceOn && <span className="hm-note">· {formatDate(projection.lowestBalanceOn)}</span>}</span><span/><strong><FD.Money amount={toCur(projection.lowestBalance,cur)} currency={cur}/></strong></div>
        <div className="fn-row"><span>{tr("Projected balance")}</span><span/><strong><FD.Money amount={toCur(projection.projectedBalance,cur)} currency={cur} /></strong></div>
        {projection.lowestBalance < 0 && <p className="fd-warn">{tr("Cash shortfall projected. Review wages, spending and financing.")}</p>}
        <details>
          <summary>{tr("Cash-flow schedule")}</summary>
          {projection.days.filter(d => d.outgoing || d.incoming || d.matches).map(d => <div className="fn-row" key={d.date}>
            <span>{formatDate(d.date)}</span><span><FD.Money amount={toCur(d.incoming+d.matches-d.outgoing,cur)} currency={cur} signed/></span>
            <strong><FD.Money amount={toCur(d.balance,cur)} currency={cur}/></strong>
          </div>)}
          <p className="hm-note">{tr("Scheduled net receipts and payments, followed by estimated closing balance. Daily operating flows are included in closing balances.")}</p>
        </details>
      </section>}
      <section className="pg-card fn-list">
        <h2 className="pg-h">{tr("Club ownership")}</h2>
        <p className="hm-note">{tr("Simulated ownership profile, not verified real-world ownership or personal wealth.")}</p>
        {reportedOwner && <p className="hm-note">{tr("Starting-world ownership")}: {reportedOwner.description} · <a href={reportedOwner.source} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "underline" }}>{tr("Source")}</a></p>}
        <div className="fn-row"><span>{tr("Ownership model")}</span><span/><strong>{tr(OWNERSHIP_LABELS[owner.kind])}</strong></div>
        <div className="fn-row"><span>{tr("Remaining owner funding capacity")}</span><span/><strong><FD.Money amount={toCur(owner.available,cur)} currency={cur}/></strong></div>
        <div className="fn-row"><span>{tr("Owner contributions")}</span><span/><strong><FD.Money amount={toCur(owner.contributed,cur)} currency={cur}/></strong></div>
      </section>
      <ValuationCard g={g} />
      <ValuationHistory g={g} />
      <ValuationRankings g={g} />
      {club.financialDistress && (club.financialDistress.administration || club.financialDistress.deficitWeeks > 0) && <section className="pg-card">
        <h2 className="pg-h">{tr("Financial distress")}</h2>
        {club.financialDistress.administration ? <><p className="fd-warn">{tr("Financial administration: new signings and bank loans are restricted.")}</p>
          <p className="hm-note">{tr("Recovery requires eight weeks of nonnegative cash.")} ({Math.floor(club.financialDistress.recoveryWeeks)}/8)</p>
          {rescue > 0 && <div className="pg-stack"><p className="hm-note">{tr("One-time owner rescue covers overdraft only. Administration restrictions remain.")} <FD.Money amount={toCur(rescue, cur)} currency={cur}/></p><FD.Button variant="secondary" onClick={() => { if (window.confirm(tr("Accept emergency owner contribution?"))) update(d => { requestOwnerRescue(d); }); }}>{tr("Emergency owner contribution")}</FD.Button></div>}</> :
          <p className="hm-note">{tr("Sustained severe overdrafts may trigger financial administration.")} ({Math.floor(club.financialDistress.deficitWeeks)}/13)</p>}
      </section>}
      {g.world.source === 'real' && <ReportedDebtCard g={g} update={update} />}
      <FinanceOverview g={g} income={inc} expenses={exp} />
      <div className="fn-grid">
        <Breakdown title={tr("Income")} rows={INCOME.map(([k, l]) => [l, L.income[k] ?? 0])} cur={cur} />
        <Breakdown title={tr("Expenses")} rows={EXPENSES.map(([k, l]) => [l, L.expenses[k] ?? 0])} cur={cur} />
      </div>
      {ownerFinancing(L.income) > 0 && <Breakdown title={tr("Owner financing")} rows={FINANCING.map(([k,l]) => [l,L.income[k] ?? 0])} cur={cur} />}
      {(L.ownerDividends ?? 0) > 0 && <Breakdown title={tr("Owner distributions")} rows={[["Dividends paid",L.ownerDividends ?? 0]]} cur={cur} />}
      <Supporters g={g} update={update} />
      <Sponsors g={g} update={update} />
      <Deals g={g} />
      <Attendances g={g} />
      <SpendingCard g={g} />
      <FansAbroad g={g} />
      <section className="pg-card">
        <h2 className="pg-h">{tr("Prize money")}</h2>
        <p className="hm-note">{tr("League prize money is paid at the end of the season, along with cup prize money for the round you reached. You are ")}{pos}{pos === 1 ? 'st' : pos === 2 ? 'nd' : pos === 3 ? 'rd' : 'th'}{tr(", worth ")}<FD.Money amount={toCur(prizeMoney(pos, n, tv), cur)} currency={cur} />{tr(" if it stays that way. Champions get ")}<FD.Money amount={toCur(prizeMoney(1, n, tv), cur)} currency={cur} />; last place <FD.Money amount={toCur(prizeMoney(n, n, tv), cur)} currency={cur} />.</p>
      </section>
      {g.lastLedger && (
        <section className="pg-card">
          <h2 className="pg-h">{tr("Last season")}</h2>
          {(g.lastLedger.ownerDividends ?? 0) > 0 && <p className="hm-note">{tr("Dividends paid")}: <FD.Money amount={toCur(g.lastLedger.ownerDividends ?? 0,cur)} currency={cur}/></p>}
          {ownerFinancing(g.lastLedger.income) > 0 && <p className="hm-note">{tr("Owner financing")}: <FD.Money amount={toCur(ownerFinancing(g.lastLedger.income),cur)} currency={cur}/></p>}
          <p className="hm-note">{tr("Income ")}<FD.Money amount={toCur(incomeExcludingOwnerFunds(g.lastLedger.income), cur)} currency={cur} />{tr(" · expenses ")}<FD.Money amount={toCur(Object.values(g.lastLedger.expenses).reduce((a, b) => a + b, 0), cur)} currency={cur} />{tr(" · result ")}<FD.Money amount={toCur(incomeExcludingOwnerFunds(g.lastLedger.income) - Object.values(g.lastLedger.expenses).reduce((a, b) => a + b, 0), cur)} currency={cur} signed /></p>
        </section>
      )}
    </div>
  );
}

/** Historical financial disclosures, kept distinct from playable loans and cash. */
function ReportedDebtCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const reports = reportedDebtFor(g.userClubId, g.world.source);
  const debt = g.clubs[g.userClubId].inheritedDebt;
  const offer = restructuringOffer(g.clubs[g.userClubId]);
  const [amount, setAmount] = useState(0);
  const payment = Math.round(fromCur(amount, g.currency));
  const max = Math.max(0, Math.min(debt?.remaining ?? 0, g.clubs[g.userClubId].balance));
  return <section className="pg-card fn-list">
    <h2 className="pg-h">{tr("Real-world reported debt")}</h2>
    <p className="hm-note">{tr("Historical disclosures, not simulated loan balances. Figures use the original reporting currency and may exclude other liabilities.")}</p>
    {debt && <div className="fn-row"><span>Simulated inherited debt<br/><small>{(debt.annualRate * 100).toFixed(1)}% · {Math.ceil(debt.remaining / Math.max(1, debt.annualPrincipal))} seasons remaining</small></span><span/><strong><FD.Money amount={toCur(debt.remaining, g.currency)} currency={g.currency}/></strong></div>}
    {debt && debt.remaining > 0 && <div className="pg-stack">
      <p className="hm-note">{tr("Estimated weekly payment")}: <FD.Money amount={toCur(inheritedDebtWeekly(g.clubs[g.userClubId]), g.currency)} currency={g.currency}/></p>
      <FD.Field label={tr("Voluntary principal repayment")}><FD.MoneyInput value={amount} onChange={setAmount} currency={g.currency} label={tr("Voluntary principal repayment")} /></FD.Field>
      <FD.Button variant="secondary" disabled={!Number.isFinite(payment) || payment <= 0 || payment > max} onClick={() => {
        if (window.confirm(tr("Confirm inherited debt repayment?"))) { update(d => { repayInheritedDebt(d, payment); }); setAmount(0); }
      }}>{tr("Repay now")}</FD.Button>
      <p className="hm-note">{tr("Available cash")}: <FD.Money amount={toCur(max, g.currency)} currency={g.currency}/></p>
    </div>}
    {offer && <div className="pg-stack">
      <h3 className="pg-h">{tr("Debt restructuring")}</h3>
      <p className="hm-note">{tr("One-time hardship refinancing adds a fee to debt and extends repayments. No new cash is received.")}</p>
      <p className="hm-note">{tr("Refinancing fee")}: <FD.Money amount={toCur(offer.fee, g.currency)} currency={g.currency}/> · {offer.years} seasons · {(offer.annualRate * 100).toFixed(1)}%</p>
      <p className="hm-note">{tr("Estimated weekly payment")}: <FD.Money amount={toCur(offer.weekly, g.currency)} currency={g.currency}/></p>
      <FD.Button variant="secondary" onClick={() => { if (window.confirm(tr("Confirm debt restructuring?"))) update(d => { restructureInheritedDebt(d); }); }}>{tr("Debt restructuring")}</FD.Button>
    </div>}
    {reports?.length ? reports.map((r) => <div key={r.scope} className="fn-row">
      <span>{r.scope}<br/><small>{r.asOf} · <a href={r.source} target="_blank" rel="noopener noreferrer" style={{ color: "inherit", textDecoration: "underline" }}>Source</a></small></span>
      <span />
      <strong>{new Intl.NumberFormat('en', { style: 'currency', currency: r.currency, maximumFractionDigits: 0 }).format(r.amount)}</strong>
    </div>) : <p className="hm-note">{tr("No verified debt disclosure in the database. This does not mean the club is debt-free.")}</p>}
  </section>;
}

/** Money still to pay or come in from transfers, and the clauses running on players. */
function FinanceOverview({ g, income, expenses }: { g: GameState; income: number; expenses: number }) {
  const cur = g.currency;
  const balance = g.clubs[g.userClubId].balance;
  const history = g.ledger.balanceHistory.filter(Number.isFinite);
  const values = history.length && history[history.length - 1] === balance ? history : [...history, balance];
  const lo = Math.min(...values), hi = Math.max(...values);
  const span = hi - lo || 1;
  const x = (i: number) => values.length === 1 ? 160 : 12 + i / (values.length - 1) * 296;
  const y = (v: number) => hi === lo ? 64 : 112 - (v - lo) / span * 96;
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  const max = Math.max(1, income, expenses);
  return (
    <div className="finance-overview">
      <section className="pg-card finance-chart">
        <h2 className="pg-h">{tr("Balance")}</h2>
        <div className="finance-chart__summary"><strong><FD.Money amount={toCur(balance, cur)} currency={cur} /></strong><span><FD.Money amount={toCur(balance - values[0], cur)} currency={cur} signed /></span></div>
        <svg viewBox="0 0 320 128" className="finance-chart__svg" aria-hidden="true">
          {[16, 48, 80, 112].map((v) => <line key={v} x1="12" x2="308" y1={v} y2={v} className="finance-chart__grid" />)}
          {lo < 0 && hi > 0 ? <line x1="12" x2="308" y1={y(0)} y2={y(0)} className="finance-chart__zero" /> : null}
          {values.length > 1 ? <><polygon points={`12,112 ${points} 308,112`} className="finance-chart__area" /><polyline points={points} className="finance-chart__line" /></> : null}
          <circle cx={x(values.length - 1)} cy={y(balance)} r="4" className="finance-chart__dot" />
        </svg>
        <div className="finance-chart__axis"><span>{tr("Season start")} · <FD.Money amount={toCur(values[0], cur)} currency={cur} /></span><span>{tr("Now")}</span></div>
        <details><summary className="fd-label">{tr("As a table")}</summary><table className="fd-mini"><thead><tr><th>#</th><th className="fd-num">{tr("Balance")}</th></tr></thead><tbody>{values.map((v, i) => <tr key={i}><td>{i + 1}</td><td className="fd-num"><FD.Money amount={toCur(v, cur)} currency={cur} /></td></tr>)}</tbody></table></details>
      </section>
      <section className="pg-card finance-chart">
        <h2 className="pg-h">{tr("Profit this season")}</h2>
        <div className="finance-chart__summary"><strong><FD.Money amount={toCur(income - expenses, cur)} currency={cur} signed /></strong></div>
        {([{ label: tr("Income"), value: income, kind: 'income' }, { label: tr("Expenses"), value: expenses, kind: 'expenses' }]).map((row) => (
          <div className="finance-flow" key={row.kind}><div><span>{row.label}</span><strong><FD.Money amount={toCur(row.value, cur)} currency={cur} /></strong></div><span className="finance-flow__track" aria-hidden="true"><span className={'finance-flow__bar--' + row.kind} style={{ width: Math.max(0, row.value / max * 100) + '%' }} /></span></div>
        ))}
      </section>
    </div>
  );
}

function Deals({ g }: { g: GameState }) {
  const cur = g.currency, us = g.userClubId;
  const owe = g.installments.filter((i) => i.clubId === us).reduce((a, i) => a + i.remaining, 0);
  const owed = g.installments.filter((i) => i.toClubId === us).reduce((a, i) => a + i.remaining, 0);
  const ids = [...new Set((g.clauses ?? []).map((c) => c.playerId))];
  const lines = ids.flatMap((id) => clauseLines(g, id).map((t) => ({ id, name: g.players[id]?.name ?? tr("Former player"), t })));
  if (!owe && !owed && !lines.length) return null;
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("Transfer deals")}</h2>
      <div className="hm-fin" style={{ maxWidth: 420 }}>
        <div><span className="pg-h">{tr("Still to pay (instalments)")}</span><strong><FD.Money amount={toCur(owe, cur)} currency={cur} /></strong></div>
        <div><span className="pg-h">{tr("Still to come in")}</span><strong><FD.Money amount={toCur(owed, cur)} currency={cur} /></strong></div>
      </div>
      {lines.length ? <ul className="med-log" style={{ marginTop: 10 }}>{lines.map((l, i) => <li key={i}><strong>{l.name}:</strong> {l.t}</li>)}</ul> : null}
    </section>
  );
}

/** Spending rules: squad cost against income, with the league's limit marked. */
function SpendingCard({ g }: { g: GameState }) {
  const club = g.clubs[g.userClubId];
  if (!club?.league) return null;
  const r = costRatio(g, g.userClubId);
  const pct = Math.round(r.ratio * 100), lim = Math.round(r.limit * 100);
  const scale = Math.max(120, pct + 10);
  const over = r.ratio > r.limit;
  const strikes = strikesOf(g, g.userClubId);
  const ban = g.rules?.bans[g.userClubId];
  const banned = !!ban && dateOf(g) <= ban;
  const cur = g.currency;
  return (
    <section className="pg-card sp" aria-labelledby="sp-h">
      <h2 className="pg-h" id="sp-h">{tr('Spending rules')}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr("Wages for a year plus a third of this season's net transfer spend, against a year's income. Judged at the end of the season: a warning, then a fine, then a transfer ban, then points off.")}</p>
      <div className="sp__row">
        <strong className="sp__big">{pct}%</strong>
        <span className={'sp__status ' + (over ? 'fd-money--neg' : 'fd-ok')}>{over ? '▲ ' + tr('Over the limit of {0}%', { 0: lim }) : '✓ ' + tr('Within the limit of {0}%', { 0: lim })}</span>
      </div>
      <div className="sp__track" role="img" aria-label={tr('Squad cost {0}% of income; the limit is {1}%.', { 0: pct, 1: lim })}>
        <span className={'sp__bar' + (over ? ' sp__bar--over' : '')} style={{ width: `${Math.min(100, (pct / scale) * 100)}%` }} />
        <span className="sp__limit" style={{ left: `${(lim / scale) * 100}%` }} />
      </div>
      <dl className="sp__facts">
        <div><dt>{tr('Wages (a year)')}</dt><dd><FD.Money amount={toCur(r.wages, cur)} currency={cur} /></dd></div>
        <div><dt>{tr('Transfers (a third of net spend)')}</dt><dd><FD.Money amount={toCur(r.transfers, cur)} currency={cur} /></dd></div>
        <div><dt>{tr('Income (a year)')}</dt><dd><FD.Money amount={toCur(r.income, cur)} currency={cur} /></dd></div>
        <div><dt>{tr('Seasons over the limit')}</dt><dd>{strikes}</dd></div>
      </dl>
      {banned ? <p className="sp__ban" role="status">{tr('Transfer ban until {0}: no signing or borrowing players.', { 0: formatDate(ban!) })}</p> : null}
    </section>
  );
}

/** Fans won abroad on summer tours, by region, and what they add to merchandise sales. */
function FansAbroad({ g }: { g: GameState }) {
  const fans = g.fansAbroad ?? {};
  if (!Object.values(fans).some((x) => x > 0)) return null;
  return (
    <section className="pg-card" aria-labelledby="fa-h">
      <h2 className="pg-h" id="fa-h">{tr('Fans abroad')}</h2>
      <p className="hm-note" style={{ marginTop: 0, marginBottom: 12 }}>{tr('Won on summer tours; they fade a little each season. Merchandise sales are {0}% higher thanks to them.', { 0: Math.round((abroadFactor(g) - 1) * 100) })}</p>
      <dl className="fa-list">
        {TOURS.filter((t) => (fans[t.region] ?? 0) > 0).map((t) => (
          <div key={t.region} className="fa-row">
            <dt>{tr(t.region)}</dt>
            <dd><span className="fd-meter fd-meter--wide" aria-hidden="true"><span className="fd-meter__bar fd-meter__bar--low" style={{ width: `${fans[t.region]}%` }} /></span><span className="fd-num">{fans[t.region]}</span></dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Estimated valuation, not available cash or an acquisition offer. */
function ValuationCard({ g }: { g: GameState }) {
  const v = clubValuation(g, g.userClubId);
  const investment = ownerInvestmentReturn(g.clubs[g.userClubId].ownership, v.equity);
  const cur = g.currency;
  const rows: Array<[string, number]> = [
    [tr("Revenue-based franchise value"), v.franchise],
    [tr("Adjusted squad asset value"), Math.round(v.squadValue * 0.5)],
    [tr("Estimated infrastructure value"), v.infrastructure],
    [tr("Estimated enterprise value"), v.enterprise],
    [tr("Balance"), v.cash],
    [tr("Transfer receivables"), v.receivables],
    [tr("Outstanding financing"), -v.debt],
    [tr("Other financial commitments"), -v.payables],
  ];
  return <section className="pg-card fn-list">
    <h2 className="pg-h">{tr("Club valuation")}</h2>
    <p className="hm-note">{tr("Simulated estimate, not a sale price or available cash.")}</p>
    {rows.map(([label, amount]) => <div className="fn-row" key={label}><span>{label}</span><span/><strong><FD.Money amount={toCur(amount,cur)} currency={cur}/></strong></div>)}
    <div className="fn-row fn-total"><span>{tr("Estimated equity value")}</span><span/><strong><FD.Money amount={toCur(v.equity,cur)} currency={cur}/></strong></div>
    {v.netAssets < 0 && <p className="hm-note">{tr("Estimated net asset shortfall")}: <FD.Money amount={toCur(-v.netAssets,cur)} currency={cur}/></p>}
    {investment && <>
      <h3 className="pg-h">{tr("Owner investment return")}</h3>
      <p className="hm-note">{tr("Estimated total return includes dividends and unrealized equity gains.")}</p>
      {([[tr("Acquisition price"),investment.purchasePrice],[tr("Owner contributions"),investment.contributions],[tr("Total owner investment"),investment.invested],[tr("Unrealized gain or loss"),investment.gain],[tr("Dividends received"),investment.dividends],[tr("Total investment gain or loss"),investment.totalGain]] as Array<[string,number]>).map(([label,amount])=><div className="fn-row" key={label}><span>{label}</span><span/><strong><FD.Money amount={toCur(amount,cur)} currency={cur}/></strong></div>)}
      <div className="fn-row fn-total"><span>{tr("Estimated return on investment")}</span><span/><strong>{investment.roi===null?'—':(investment.roi*100).toFixed(1)+'%'}</strong></div>
    </>}
  </section>;
}

function ValuationHistory({ g }: { g: GameState }) {
  const history = g.clubs[g.userClubId].valuationHistory ?? [];
  if (!history.length) return null;
  const cur = g.currency;
  const max = Math.max(1,...history.map(v=>Math.max(v.enterprise,v.equity)));
  const x = (i:number) => history.length === 1 ? 160 : 12 + i / (history.length-1)*296;
  const y = (v:number) => 112 - v/max*96;
  const points = (key:'enterprise'|'equity') => history.map((v,i)=>`${x(i)},${y(v[key])}`).join(' ');
  return <section className="pg-card finance-chart">
    <h2 className="pg-h">{tr("Valuation history")}</h2>
    <p className="hm-note">{tr("Season-opening estimates; historical values are not reconstructed for older saves.")}</p>
    {history.length > 1 && <svg viewBox="0 0 320 128" className="finance-chart__svg" aria-hidden="true">
      {[16,48,80,112].map(v=><line key={v} x1="12" x2="308" y1={v} y2={v} className="finance-chart__grid"/>)}
      <polyline points={points('enterprise')} className="finance-chart__line" style={{strokeDasharray:'5 4'}}/>
      <polyline points={points('equity')} className="finance-chart__line"/>
    </svg>}
    <p className="hm-note">{tr("Estimated enterprise value")} — {tr("Dashed line")} · {tr("Estimated equity value")} — {tr("Solid line")}</p>
    <table className="fd-mini"><thead><tr><th>{tr("Season")}</th><th className="fd-num">{tr("Estimated enterprise value")}</th><th className="fd-num">{tr("Estimated equity value")}</th></tr></thead>
      <tbody>{history.slice().reverse().map(v=><tr key={v.year}><td>{seasonLabel(v.year)}</td><td className="fd-num"><FD.Money amount={toCur(v.enterprise,cur)} currency={cur}/></td><td className="fd-num"><FD.Money amount={toCur(v.equity,cur)} currency={cur}/></td></tr>)}</tbody></table>
  </section>;
}

function ValuationRankings({ g }: { g: GameState }) {
  const [metric,setMetric] = useState<ValuationMetric>('equity');
  const [league,setLeague] = useState('');
  const [expanded,setExpanded] = useState(false);
  const cur = g.currency;
  // Keep the full world calculation opt-in on the already extensive finance page.
  const rows = expanded ? valuationRankings(g,metric,league || undefined) : [];
  const own = rows.find(r=>r.clubId===g.userClubId);
  const shown = rows.slice(0,20);
  if (own && own.rank>20) shown.push(own);
  return <section className="pg-card fn-list">
    <h2 className="pg-h">{tr("Club valuation rankings")}</h2>
    <p className="hm-note">{tr("Live estimates for league clubs in your simulated world.")}</p>
    <FD.Button variant="secondary" onClick={()=>setExpanded(v=>!v)}>{expanded ? tr("Hide valuation rankings") : tr("Show valuation rankings")}</FD.Button>
    {expanded && <>
      <div className="fn-row"><label htmlFor="valuation-metric">{tr("Rank by valuation")}</label><span/><select id="valuation-metric" value={metric} onChange={e=>setMetric(e.target.value==='enterprise'?'enterprise':'equity')}><option value="equity">{tr("Estimated equity value")}</option><option value="enterprise">{tr("Estimated enterprise value")}</option></select></div>
      <div className="fn-row"><label htmlFor="valuation-league">{tr("League")}</label><span/><select id="valuation-league" value={league} onChange={e=>setLeague(e.target.value)}><option value="">{tr("All leagues")}</option>{g.world.leagues.map(l=><option value={l.id} key={l.id}>{l.name}</option>)}</select></div>
      {own && <p className="hm-note">{tr("Your club")}: #{own.rank} / {rows.length}</p>}
      <table className="fd-mini"><thead><tr><th>#</th><th>{tr("Club")}</th><th className="fd-num">{metric==='equity'?tr("Estimated equity value"):tr("Estimated enterprise value")}</th></tr></thead><tbody>{shown.map(r=><tr key={r.clubId}><td>{r.rank}</td><td>{r.clubId===g.userClubId?<strong>{g.clubs[r.clubId].name}</strong>:g.clubs[r.clubId].name}</td><td className="fd-num"><FD.Money amount={toCur(r[metric],cur)} currency={cur}/></td></tr>)}</tbody></table>
    </>}
  </section>;
}
