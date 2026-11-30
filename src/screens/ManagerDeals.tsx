/* Two managers: an offer to the other manager for one of their players (on his profile), and the deals between
   you (on Transfers). */
import { useState } from 'react';
import { FD } from '../ds';
import { hotSeat } from '../engine/humans';
import { offerToManager, offersFor } from '../engine/managerdeals';
import type { GameState, Player } from '../engine/types';
import { tr } from '../i18n';
import { fromCur, toCur } from '../store';

const managerOf = (g: GameState, clubId: string) => hotSeat(g)?.humans.find((h) => h.clubId === clubId)?.managerName ?? '';

export function ManagerDealCard({ g, p, update }: { g: GameState; p: Player; update: (fn: (d: GameState) => void) => void }) {
  const [kind, setKind] = useState<'transfer' | 'loan'>('transfer');
  const [fee, setFee] = useState(Math.round(toCur(p.value, g.currency) / 1e5) / 10);
  const [swap, setSwap] = useState('');
  const [note, setNote] = useState('');
  const who = managerOf(g, p.clubId);
  const mine = Object.values(g.players).filter((x) => x.clubId === g.userClubId && x.squad === 'First team' && !x.loan).sort((a, b) => b.value - a.value);
  const send = () => {
    let err: string | null = null;
    update((d) => { err = offerToManager(d, p.id, kind, fromCur(Math.round(fee * 1e6), g.currency), kind === 'transfer' && swap ? swap : undefined); });
    setTimeout(() => setNote(err ? tr(err) : tr('Offer sent. {0} answers on their turn.', { 0: who })), 0);
  };
  return (
    <section className="pg-card md-deal" aria-labelledby="md-deal-h">
      <h2 className="pg-h" id="md-deal-h">{tr('Make an offer to {0}', { 0: who })}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr('{0} plays for {1}, the other manager on this save. They accept, reject or ask for more on their turn.', { 0: p.name, 1: who })}</p>
      <div className="md-deal__form">
        <label className="hs-add__field"><span className="fd-label">{tr('Deal')}</span>
          <select className="fd-input" value={kind} onChange={(e) => setKind(e.target.value as 'transfer' | 'loan')}><option value="transfer">{tr('Transfer')}</option><option value="loan">{tr('Loan to the end of the season')}</option></select></label>
        <label className="hs-add__field"><span className="fd-label">{kind === 'loan' ? tr('Loan fee (millions)') : tr('Fee (millions)')}</span>
          <span className="fd-input"><input type="number" min={0} step={0.1} value={fee} onChange={(e) => setFee(Math.max(0, Number(e.target.value)))} /></span></label>
        {kind === 'transfer' ? <label className="hs-add__field"><span className="fd-label">{tr('Plus one of your players (optional)')}</span>
          <select className="fd-input" value={swap} onChange={(e) => setSwap(e.target.value)}><option value="">{tr('None')}</option>{mine.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.pos})</option>)}</select></label> : null}
      </div>
      <div className="pg-row" style={{ marginTop: 12 }}><FD.Button onClick={send}>{tr('Send offer')}</FD.Button>{note ? <span className="hm-note" role="status">{note}</span> : null}</div>
    </section>
  );
}

const STATUS: Record<string, string> = { open: 'Waiting for an answer', countered: 'Higher price asked', accepted: 'Agreed', rejected: 'Rejected', withdrawn: 'Withdrawn', failed: 'Fell through' };

/** Transfers: the deals between the two managers. */
export function ManagerDealsList({ g }: { g: GameState }) {
  if (!hotSeat(g)) return null;
  const list = offersFor(g).slice().reverse().slice(0, 12);
  return (
    <section className="pg-card" aria-labelledby="md-list-h">
      <h2 className="pg-h" id="md-list-h">{tr('Between managers')}</h2>
      {list.length ? (
        <ul className="st-list">{list.map((o) => {
          const p = g.players[o.playerId];
          const buying = o.buyerId === g.userClubId;
          return <li key={o.id}><strong>{p?.name ?? '—'}</strong> <span className="fd-muted">· {buying ? tr('you buy from {0}', { 0: managerOf(g, o.sellerId) }) : tr('{0} buys from you', { 0: managerOf(g, o.buyerId) })} · {o.kind === 'loan' ? tr('loan') : tr('transfer')} · <FD.Money amount={toCur(o.fee, g.currency)} currency={g.currency} /></span><br />{tr(STATUS[o.status])}{o.note ? ` · ${tr(o.note)}` : ''}</li>;
        })}</ul>
      ) : <p className="hm-note" style={{ margin: 0 }}>{tr("No deals yet. Open one of the other manager's players to make an offer.")}</p>}
    </section>
  );
}
