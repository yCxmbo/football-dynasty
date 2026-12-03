import { registrationWarning } from '../engine/registration';
import { contestFor } from '../engine/contests';
import { formatDate } from '../engine/fixtures';
import { useState } from 'react';
import { FD } from '../ds';
import MetricCard from '../components/ui/MetricCard';
import { transferPriority } from '../engine/transfer-preferences';
import { agentDemand, greedyAgent } from '../engine/deals';
import { leagueScale, squadOf } from '../engine/game';
import { askingPrice, sellerStrategy, expectedRole, knowledgeOf, seenRange, swapValue, wageBill, wageDemand, windowOpen, type OfferTerms } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { fromCur, toCur } from '../store';
import type { Screen } from './shared';
import { WindowBanner } from './Transfers';
import { tr, trMsg } from '../i18n';

export default function Offer({ g, id, go, submit }: { g: GameState; id?: string; go: (s: Screen, id?: string) => void; submit: (id: string, o: OfferTerms) => void }) {
  const [swap, setSwap] = useState('');
  const [useCounter, setUseCounter] = useState(false);
  const p = id ? g.players[id] : undefined;
  if (!p) return <div className="pg-empty">{tr("Player not found. ")}<button className="pg-link" onClick={() => go('transfers')}>{tr("Back to transfers")}</button></div>;
  const cur = g.currency;
  const club = g.clubs[g.userClubId];
  const neg = g.negotiations[p.id];
  const counter = useCounter && neg?.lastResponse?.counterTerms?.swapPlayerId === (swap || undefined) ? neg?.lastResponse?.counterTerms : undefined;
  const signed = p.clubId === g.userClubId;
  const k = knowledgeOf(g, p);
  const ask = askingPrice(g, p);
  const [lo, hi] = seenRange(p.ability, k);
  const c = (n: number) => toCur(n, cur);
  const agent = agentDemand(p, ask, g);
  const free = !g.clubs[p.clubId];
  const swapOptions = free ? [] : squadOf(g, g.userClubId).filter((x) => x.squad === 'First team' && !x.loan && x.injuredFor <= 0 && swapValue(g, x.id, p.clubId) > 0).sort((a, b) => b.value - a.value);
  const swapWorth = swap ? swapValue(g, swap, p.clubId) : 0;
  const war = contestFor(g, p.id);
  const regWarn = registrationWarning(g, p);
  const money = (n: number) => FD.formatMoney(c(n), cur);
  const outstanding = g.installments.filter(i => i.clubId === club.id).reduce((total, i) => total + i.remaining, 0);
  const receivable = g.installments.filter(i => i.toClubId === club.id).reduce((total, i) => total + i.remaining, 0);
  const strategy = free ? undefined : sellerStrategy(g, p);
  const priority = k >= 100 ? transferPriority(g, p) : undefined;
  return (
    <div className="pg-stack">
      <WindowBanner g={g} />
      {!signed && p.releaseClause && <p className="pg-card loan-note">{tr("Release clause: ")}{FD.formatMoney(c(p.releaseClause), cur)}{tr(". Offer at least that, all up front, and ")}{g.clubs[p.clubId]?.name}{tr(" can't refuse: only the player has to agree.")}</p>}
      {signed ? (
        <div className="pg-card pg-row" style={{ justifyContent: 'space-between' }}>
          <span><strong className="fd-ok">{tr("Done deal.")}</strong> {neg?.lastResponse?.message}</span>
          <span className="pg-row"><FD.Button variant="secondary" onClick={() => go('transfers')}>{tr("Back to transfers")}</FD.Button><FD.Button onClick={() => go('player', p.id)}>{tr("View player")}</FD.Button></span>
        </div>
      ) : (
        <>
        <section className="pg-card offer-workspace" aria-labelledby="offer-overview">
          <div className="offer-workspace-heading">
            <div><span className="fd-label">{trMsg('Transfer negotiations')}</span><h2 className="pg-h" id="offer-overview">{p.name}</h2><p className="hm-note">{p.pos} · {p.age} · {g.clubs[p.clubId]?.name ?? tr("Free agent")}</p></div>
            <span className="offer-status">{neg?.blockedUntilWindow ? trMsg('Talks ended') : war ? trMsg('Bidding war') : neg?.lastResponse?.status === 'counter' ? trMsg('Counteroffer received') : trMsg('Negotiating')}</span>
          </div>
          <div className="offer-metrics">
            <MetricCard label={trMsg('Asking price')} value={money(ask)} tone="teal"/>
            <MetricCard label={trMsg('Transfer budget')} value={money(club.transferBudget)}/>
            <MetricCard label={trMsg('Weekly wage room')} value={money(club.wageBudget - wageBill(g))}/>
            <MetricCard label={trMsg('Outstanding installments')} value={money(outstanding)} tone={outstanding > 0 ? 'warning' : 'default'} detail={trMsg('Already committed')}/>
            <MetricCard label={trMsg('Future receipts')} value={money(receivable)}/>
            <MetricCard label={trMsg('Player priority')} value={priority ? trMsg(priority) : trMsg('Full scouting required')} detail={trMsg('Transfer motivation')}/>
          </div>
          {strategy && <div className="offer-stance">
            <div><span className="fd-label">{trMsg('Seller stance')}</span><strong>{trMsg(strategy.stance === 'protective' ? 'Protective' : strategy.stance === 'open' ? 'Open to selling' : 'Balanced')}</strong></div>
            <div><span className="fd-label">{trMsg('Inadequate offers')}</span><strong>{neg?.attempts ?? 0} / {strategy.patience}</strong></div>
            <div><span className="fd-label">{trMsg('Negotiation patience')}</span><progress max={strategy.patience} value={Math.max(0, strategy.patience - (neg?.attempts ?? 0))} aria-label={trMsg('Remaining negotiation patience')}/></div>
          </div>}
        </section>
        <section className="pg-card deal-extras">
          <div>
            <span className="fd-label">{tr("His agent")}</span>
            <p className="hm-note" style={{ margin: 0 }}>{tr("Wants about ")}<strong>{FD.formatMoney(c(agent), cur)}</strong>{tr(" for the deal")}{greedyAgent(p) ? tr(" (a hard bargainer)") : ''}{tr(". Pay that in the agent's fee and he'll talk his client into a wage up to 10% lower.")}</p>
          </div>
          {swapOptions.length ? (
            <label className="tac-field"><span className="fd-label">{tr("Include a player (swap)")}</span>
              <select className="fd-input" value={swap} aria-label={tr("Include one of your players in the deal")} onChange={(e) => setSwap(e.target.value)}>
                <option value="">{tr("No player")}</option>
                {swapOptions.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.pos}, {x.age}) · worth {FD.formatMoney(c(swapValue(g, x.id, p.clubId)), cur)}{tr(" to them")}</option>)}
              </select>
              {swap ? <span className="hm-note">{g.clubs[p.clubId]?.name} count {g.players[swap]?.name} as {FD.formatMoney(c(swapWorth), cur)}{tr(" towards the fee, so you can offer less cash. He joins them if the deal is done.")}</span> : null}
            </label>
          ) : null}
        </section>
        {war ? (
          <section className="pg-card" aria-labelledby="war-h">
            <h2 className="pg-h" id="war-h">{tr('Competing clubs')}</h2>
            <ul className="st-list">{war.rivals.map((r) => <li key={r.clubId}><strong>{g.clubs[r.clubId]?.name}</strong> <span className="fd-muted">· {tr('about')} {FD.formatMoney(c(r.fee), cur)} · {money(r.wage)} / {trMsg('week')}{r.raised ? ` · ${tr('raised once')}` : ''}</span></li>)}</ul>
            <p className="hm-note" style={{ marginBottom: 0 }}>{tr('{0} decides on {1}. Improve your offer before then; he weighs wages, the role he would have, the club and continental football.', { 0: p.name, 1: formatDate(war.until) })}</p>
          </section>
        ) : null}
        {neg?.lastResponse?.counterTerms && (() => {
          const proposal = neg.lastResponse.counterTerms;
          return <section className="pg-card" aria-label={trMsg('Seller counteroffer')}>
            <h2 className="pg-h">{trMsg('Seller counteroffer')}</h2>
            <p className="hm-note">{trMsg(neg.lastResponse.message)}</p>
            <div className="offer-metrics offer-counter-metrics">
              <MetricCard label={trMsg('Guaranteed fee')} value={money(proposal.fee)} tone="teal"/>
              <MetricCard label={trMsg('Upfront fee')} value={money(Math.round(proposal.fee * proposal.upfront / 100))} detail={`${proposal.upfront}%`}/>
              <MetricCard label={trMsg('Deferred fee')} value={money(proposal.fee - Math.round(proposal.fee * proposal.upfront / 100))} detail={`${proposal.months} ${trMsg('months')}`}/>
              <MetricCard label={trMsg('Appearance bonus')} value={money(proposal.appearanceFee)}/>
              <MetricCard label={trMsg('Goal bonus')} value={money(proposal.goalBonus)}/>
              <MetricCard label={trMsg('Sell-on clause')} value={`${proposal.sellOn}%`}/>
            </div>
            {proposal.swapPlayerId && <p className="hm-note">{trMsg('Player exchange')}: {g.players[proposal.swapPlayerId]?.name ?? trMsg('Unavailable player')}</p>}
            <p className="hm-note">{trMsg('Personal contract and agent fees are separate. Review the form before submitting.')}</p>
            <FD.Button variant="secondary" onClick={() => {
              // Remount the offer form with the proposed terms; never auto-submit a deal.
              setSwap(proposal.swapPlayerId ?? '');
              setUseCounter(true);
            }}>{trMsg('Use counteroffer')}</FD.Button>
          </section>;
        })()}
        {regWarn ? <p className="hm-note pred-down">{trMsg(regWarn)}</p> : null}
        <FD.TransferOffer
          key={p.id + swap + (counter ? JSON.stringify(counter) : '')}
          player={{ name: p.name, pos: p.pos, age: p.age, club: g.clubs[p.clubId]?.name ?? tr("Free agent"), ability: Math.round((lo + hi) / 2), value: c(p.value), askingPrice: c(Math.max(0, ask - swapWorth)), wage: c(p.wage), wantsWage: c(wageDemand(g, p)) }}
          currency={cur} scale={leagueScale(g)}
          transferBudget={c(club.transferBudget)} wageBudget={c(club.wageBudget - wageBill(g))}
          initial={{ agentFee: c(agent), fee: c(counter?.fee ?? Math.max(0, (neg?.lastResponse?.counterTerms ? ask : neg?.lastResponse?.counter ?? ask) - swapWorth)), upfront: counter?.upfront ?? 100, months: counter?.months ?? 12, ...(counter ? { appearanceFee: c(counter.appearanceFee), goalBonus: c(counter.goalBonus), sellOn: counter.sellOn } : {}), wage: c(wageDemand(g, p)), years: p.age >= 32 ? 1 : 3, role: expectedRole(g, p), contractType: p.age <= 19 ? 'youth' : 'full-time' }}
          response={neg?.lastResponse}
          onCancel={() => go('player', p.id)}
          onSubmit={(o: OfferTerms) => windowOpen(g) && submit(p.id, { ...o, ...(swap ? { swapPlayerId: swap } : {}), fee: fromCur(o.fee, cur), appearanceFee: fromCur(o.appearanceFee, cur), goalBonus: fromCur(o.goalBonus, cur), wage: fromCur(o.wage, cur), signingBonus: fromCur(o.signingBonus, cur), releaseClause: fromCur(o.releaseClause, cur), agentFee: fromCur(o.agentFee, cur) })}
        />
        </>
      )}
      {!signed && p.clubId !== 'free' && <p className="hm-note">{trMsg("The selling club looks at what the fee is worth now: money paid later and add-ons count for less. Negotiation patience depends on the seller.")}</p>}
    </div>
  );
}
