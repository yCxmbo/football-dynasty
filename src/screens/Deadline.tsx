import { pName } from '../engine/namesakes';
import { useEffect, useRef, useState } from 'react';
import { FD } from '../ds';
import { CLOSE, clock, closingWindow, deadlineLive, deadlinePending, deadlineTick, OPEN, skipDeadline, startDeadline, type TickerItem } from '../engine/deadline';
import { respondToBid } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { toCur } from '../store';
import type { Screen } from './shared';
import { tr, trMsg } from '../i18n';

const KIND: Record<TickerItem['kind'], string> = { info: 'News', deal: 'Deal', bid: 'Bid', approach: 'Call', in: 'Signed', out: 'Sold', lapsed: 'Lapsed' };
const SPEEDS = [{ ms: 2200, label: tr("Slow") }, { ms: 1100, label: tr("Normal") }, { ms: 450, label: tr("Fast") }];

/** Deadline day, live: the clock runs from 09:00 to midnight; it pauses when a bid needs an answer. */
export default function Deadline({ g, go, update, onDone }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void; onDone: () => void }) {
  const pending = deadlinePending(g), live = deadlineLive(g);
  const dl = g.deadline;
  const [running, setRunning] = useState(true);
  const [speed, setSpeed] = useState(1);
  // open the day when you arrive on it
  useEffect(() => { if (pending && !live) update((d) => { startDeadline(d); }); }, [pending, live]); // eslint-disable-line react-hooks/exhaustive-deps
  const openBids = dl && live ? Object.keys(dl.bidUntil).map((id) => g.bids.find((b) => b.id === id)).filter((b) => b && b.status === 'open') : [];
  const bidCount = useRef(0);
  // a new bid stops the clock so you can answer it
  useEffect(() => { if (openBids.length > bidCount.current) setRunning(false); bidCount.current = openBids.length; }, [openBids.length]);
  useEffect(() => {
    if (!live || !running) return;
    const t = setTimeout(() => update((d) => deadlineTick(d)), SPEEDS[speed].ms);
    return () => clearTimeout(t);
  }, [live, running, speed, dl?.hour, dl?.ticker.length]); // eslint-disable-line react-hooks/exhaustive-deps

  const w = closingWindow(g);
  if (!w || !dl || dl.date !== w.to) {
    return <div className="pg-stack"><h1 className="pg-title">{tr("Deadline day")}</h1><div className="pg-card pg-empty">{w ? tr("Opening the day…") : tr("There's no deadline day today. It comes on the last day of each transfer window; the day's summary is in your inbox.")}</div></div>;
  }
  const done = dl.done;
  const hour = Math.min(dl.hour, CLOSE + 1);
  const progress = done ? 1 : (hour - OPEN) / (CLOSE + 1 - OPEN);
  const approaches = done ? [] : dl.ticker.filter((t) => t.kind === 'approach' && t.playerId && g.players[t.playerId]?.clubId !== g.userClubId);
  const items = [...dl.ticker].reverse();
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Deadline day")}</h1><p className="pg-sub">{done ? 'The window has shut.' : tr("The {0} shuts at midnight. Bids for your players stop the clock until you answer.", { 0: w.label })}</p></div>
        <div className="dl-clock" role="timer" aria-live="off" aria-label={done ? 'Window shut' : `Time: ${clock(hour)}`}>
          <span className="dl-clock__time">{done ? tr("Shut") : clock(hour)}</span>
          <span className="dl-clock__bar" aria-hidden="true"><span style={{ width: `${Math.round(progress * 100)}%` }} /></span>
        </div>
      </div>

      <div className="pg-row dl-controls">
        {done ? <FD.Button icon="play" onClick={onDone}>{tr("Continue")}</FD.Button> : <>
          <FD.Button variant="secondary" onClick={() => setRunning((r) => !r)}>{running ? tr("Pause") : tr("Resume")}</FD.Button>
          <FD.Button variant="secondary" onClick={() => update((d) => deadlineTick(d))}>{tr("Next hour")}</FD.Button>
          <div className="fd-seg" role="radiogroup" aria-label={tr("Clock speed")}>
            {SPEEDS.map((s, i) => <button key={tr(s.label)} type="button" role="radio" aria-checked={speed === i} className={'fd-seg__opt' + (speed === i ? ' is-on' : '')} onClick={() => setSpeed(i)}>{tr(s.label)}</button>)}
          </div>
          <FD.Button variant="ghost" onClick={() => update((d) => skipDeadline(d))} title={tr("Runs on until midnight, stopping if a bid comes in")}>{tr("Skip to the close")}</FD.Button>
        </>}
      </div>

      <div className="dl-grid">
        <div className="pg-stack" style={{ gap: 16 }}>
          <section className="pg-card">
            <h2 className="pg-h">{tr("Needs an answer")}</h2>
            {openBids.length ? <div className="sc-list">{openBids.map((b) => {
              const p = g.players[b!.playerId];
              return (
                <div key={b!.id} className="sc-item dl-bid">
                  <button type="button" className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
                  <span className="fd-muted">{g.clubs[b!.fromClubId].name} offer</span>
                  <strong><FD.Money amount={toCur(b!.fee, g.currency)} currency={g.currency} /></strong>
                  <span className="fd-muted">value <FD.Money amount={toCur(p.value, g.currency)} currency={g.currency} />{tr(" · answer by ")}{dl.bidUntil[b!.id] > CLOSE ? 'midnight' : clock(dl.bidUntil[b!.id])}</span>
                  <span className="pg-row"><FD.Button size="sm" variant="ghost" onClick={() => { update((d) => respondToBid(d, b!.id, false)); setRunning(true); }}>{tr("Reject")}</FD.Button><FD.Button size="sm" onClick={() => { update((d) => respondToBid(d, b!.id, true)); setRunning(true); }}>{tr("Accept")}</FD.Button></span>
                </div>
              );
            })}</div> : <p className="hm-note">{done ? tr("Nothing: the window is shut.") : tr("No bids waiting. Late bids for your players appear here, and the clock stops for them.")}</p>}
          </section>
          {!done ? (
            <section className="pg-card">
              <h2 className="pg-h">{tr("Agents on the phone")}</h2>
              {approaches.length ? <div className="sc-list">{approaches.map((t) => {
                const p = g.players[t.playerId!];
                return (
                  <div key={t.playerId} className="sc-item">
                    <button type="button" className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
                    <span className="fd-muted">{p.pos}, {p.age} · {g.clubs[p.clubId]?.name}</span>
                    <span className="fd-muted">{tr("around ")}<FD.Money amount={toCur(t.fee ?? p.value, g.currency)} currency={g.currency} /></span>
                    <FD.Button size="sm" variant="secondary" onClick={() => { setRunning(false); go('offer', p.id); }}>{tr("Make an offer")}</FD.Button>
                  </div>
                );
              })}</div> : <p className="hm-note">{tr("Agents call through the day with players who could join you before the close.")}</p>}
            </section>
          ) : null}
        </div>

        <section className="pg-card">
          <h2 className="pg-h">{tr("Live")}</h2>
          <ol className="dl-ticker" aria-live="polite" aria-relevant="additions" tabIndex={0} aria-label={tr("Deadline day news, latest first")}>
            {items.map((t, i) => (
              <li key={dl.ticker.length - i} className={`dl-item dl-item--${t.kind}${t.abroad ? " dl-item--abroad" : ""}`}>
                <span className="dl-item__time">{clock(t.hour)}</span>
                <span className="dl-item__kind">{KIND[t.kind]}</span>
                <span className="dl-item__text">{trMsg(t.text)}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
