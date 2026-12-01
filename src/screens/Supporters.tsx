import { useState } from 'react';
import { fanWord, setTicketPrice, TICKETS } from '../engine/fans';
import { ChartNav } from './ChartNav';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';

/** Supporters' mood, its recent course and reasons, and ticket prices. */
export default function Supporters({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const f = g.fans ?? { mood: 60, ticket: 'normal' as const, trend: [], notes: [] };
  const m = Math.round(f.mood);
  const tone = m >= 62 ? 'low' : m >= 30 ? 'medium' : 'high';
  const [pt, setPt] = useState<number | null>(null);
  const pts = f.trend.length > 1 ? f.trend.map((v, i) => `${(i / (f.trend.length - 1)) * 200},${40 - (v / 100) * 40}`).join(' ') : '';
  return (
    <section className="pg-card fans" aria-labelledby="fans-h">
      <div className="talk__head">
        <h2 className="pg-h" id="fans-h" style={{ margin: 0 }}>{tr("Supporters")}</h2>
        <span className="fd-muted talk__meta">{tr(fanWord(m))} · {m}/100</span>
      </div>
      <div className="fans__grid">
        <div>
          <span className="fd-meter fd-meter--wide"><span className={`fd-meter__bar fd-meter__bar--${tone}`} style={{ width: m + '%' }} /></span>
          {pts ? (
            <ChartNav label={tr("Supporters' mood over your last {0} matches: from {1} to {2}", { 0: f.trend.length, 1: f.trend[0], 2: f.trend[f.trend.length - 1] })} count={f.trend.length} index={pt} setIndex={setPt}
              describe={(i) => tr('Match {0} of {1}: mood {2}', { 0: i + 1, 1: f.trend.length, 2: f.trend[i] })}>
              <svg className="fans__trend" viewBox="0 0 200 40" preserveAspectRatio="none">
                <line x1="0" x2="200" y1="20" y2="20" className="fans__mid" />
                <polyline points={pts} className="fans__line" />
                {pt !== null ? <line x1={(pt / Math.max(1, f.trend.length - 1)) * 200} x2={(pt / Math.max(1, f.trend.length - 1)) * 200} y1="0" y2="40" className="fans__cursor" /> : null}
              </svg>
            </ChartNav>
          ) : <p className="hm-note">{tr("The trend appears once you've played a few matches.")}</p>}
          <p className="hm-note" style={{ margin: 0 }}>{tr("Results against expectations move them most (derbies count double). Signing a star lifts them, selling one hurts. A happy ground (75+) gives a small lift at home and fills more seats; the board listens to the stands.")}</p>
        </div>
        <div>
          <span className="fd-label">{tr("Recently")}</span>
          <ul className="fans__notes">{f.notes.length ? f.notes.map((n, i) => <li key={i}>{n}</li>) : <li className="fd-muted">{tr("Nothing much to report.")}</li>}</ul>
          <span className="fd-label">{tr("Ticket prices")}</span>
          <div className="fd-seg" role="radiogroup" aria-label={tr("Ticket prices")}>
            {TICKETS.map((t) => <button key={t.id} type="button" role="radio" aria-checked={f.ticket === t.id} className={'fd-seg__opt' + (f.ticket === t.id ? ' is-on' : '')} title={t.desc} onClick={() => update((d) => setTicketPrice(d, t.id))}>{t.label}</button>)}
          </div>
          <p className="hm-note" style={{ margin: '4px 0 0' }}>{TICKETS.find((t) => t.id === f.ticket)!.desc}</p>
        </div>
      </div>
    </section>
  );
}
