import { FD } from '../ds';
import { formatDate } from '../engine/fixtures';
import { canRush, injuryDuration, medicalReport, RELAPSE_CHANCE, returnDate, riskWord, rushBack } from '../engine/medical';
import { staffRating } from '../engine/staff';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import { tr } from '../i18n';

/** The medical centre: who is out and until when, injury risk across the squad with the physio's advice, and
    the season's injuries. */
export default function Medical({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const r = medicalReport(g);
  const physio = g.staff?.physio, fitness = g.staff?.fitness;
  const high = r.fit.filter((x) => x.risk >= 60).length;
  const name = (id: string, n: string) => <button type="button" className="pg-link club-name" onClick={() => go('player', id)}><strong>{n}</strong></button>;
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Medical centre")}</h1><p className="pg-sub">{r.injured.length}{tr(" injured · ")}{high}{tr(" at high risk · head physio ")}{physio ? `${physio.name} (${staffRating(g, 'physio')}/20)` : 'none: hire one on the Staff screen'}{fitness ? tr(" · fitness coach {0} ({1}/20)", { 0: fitness.name, 1: staffRating(g, 'fitness') }) : ''}</p></div>
      </div>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Injured")}</h2>
        {r.injured.length ? (
          <div className="fd-table-wrap"><table className="fd-table">
            <thead><tr><th scope="col"><span className="fd-th">{tr("Player")}</span></th><th scope="col"><span className="fd-th">{tr("Injury")}</span></th><th scope="col" className="fd-num"><span className="fd-th">{tr("Out")}</span></th><th scope="col"><span className="fd-th">{tr("Back around")}</span></th><th scope="col"><span className="fd-th">{tr("Rush back")}</span></th></tr></thead>
            <tbody>{r.injured.map((p) => {
              const back = returnDate(g, p);
              const duration = injuryDuration(g, p);
              return (
                <tr key={p.id}>
                  <td>{name(p.id, p.name)} <span className="fd-pos">{p.pos}</span></td>
                  <td>{p.injury?.type ?? tr("Injury")}{p.injury?.rushed ? <span className="fd-tag fd-tag--warn" style={{ marginLeft: 6 }}>{tr("Rushed")}</span> : null}</td>
                  <td className="fd-num">{duration.amount} {tr(duration.amount === 1 ? duration.unit : duration.unit + 's')}</td>
                  <td>{back ? formatDate(back) : '—'}</td>
                  <td>{canRush(p) ? <FD.Button size="sm" variant="secondary" onClick={() => { if (window.confirm(tr("Rush {0} back? He'll be out {1} instead of {2}, but has about a {3}% chance in each of his first two games of breaking down again, for longer.", { 0: p.name, 1: Math.ceil(duration.amount / 2) + ' ' + tr(duration.unit + 's'), 2: duration.amount + ' ' + tr(duration.unit + 's'), 3: Math.round(RELAPSE_CHANCE * 100) }))) update((d) => rushBack(d, p.id)); }}>{tr("Rush back")}</FD.Button> : <span className="fd-muted">{p.injury?.rushed ? tr("Already rushed") : tr("Back soon")}</span>}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
        ) : <p className="hm-note">{tr("Nobody is injured.")}</p>}
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("Injury risk")}</h2>
        <p className="hm-note" style={{ marginTop: 0 }}>{tr("From how injury-prone he is, how tired, his age and natural fitness, your fitness coach and training facilities. Rested, fresh players get hurt less.")}</p>
        <div className="fd-table-wrap"><table className="fd-table">
          <thead><tr><th scope="col"><span className="fd-th">{tr("Player")}</span></th><th scope="col"><span className="fd-th">{tr("Risk")}</span></th><th scope="col" className="fd-num"><span className="fd-th">{tr("Fitness")}</span></th><th scope="col"><span className="fd-th">{tr("Physio's advice")}</span></th></tr></thead>
          <tbody>{r.fit.map(({ p, risk, advice }) => (
            <tr key={p.id}>
              <td>{name(p.id, p.name)} <span className="fd-pos">{p.pos}</span></td>
              <td><span className="sub-cond"><span className="fd-meter"><span className={`fd-meter__bar fd-meter__bar--${risk >= 60 ? 'high' : risk >= 38 ? 'medium' : 'low'}`} style={{ width: risk + '%' }} /></span><span className={risk >= 60 ? 'fd-money--neg' : risk >= 38 ? 'fd-warn' : 'fd-muted'}>{tr(riskWord(risk))}</span></span></td>
              <td className="fd-num">{Math.round(p.condition ?? 100)}%</td>
              <td className={advice ? '' : 'fd-muted'}>{advice ?? tr("Fine to play")}</td>
            </tr>
          ))}</tbody>
        </table></div>
      </section>
      <section className="pg-card">
        <h2 className="pg-h">{tr("This season's injuries")}</h2>
        {r.log.length ? (
          <ul className="med-log">{r.log.map((l, i) => <li key={i}><span className="fd-muted">{formatDate(l.date)}</span> {name(l.playerId, l.name)} · {l.type}{tr(" · out ")}{l.calendarDays ?? l.out} {tr(l.calendarDays !== undefined ? (l.calendarDays === 1 ? 'day' : 'days') : (l.out === 1 ? 'match' : 'matches'))} <span className="fd-muted">({l.cause === 'training' ? tr("in training") : l.cause === 'relapse' ? 'relapse' : tr("in a match")})</span></li>)}</ul>
        ) : <p className="hm-note">{tr("No injuries yet this season.")}</p>}
      </section>
    </div>
  );
}
