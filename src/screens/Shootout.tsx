/* The penalty shootout of a match you are watching: set your order before the first kick, then take your kicks one
   at a time (place it or power it); the other side's kicks come when you press for them. Each kick is announced. */
import { kickChance, keeperHabit, setShootoutOrder, shootoutState, takeKick, type Aim, type LiveMatch } from '../engine/live';
import { tr, trMsg } from '../i18n';

const surname = (n: string) => n.split(' ').slice(-1)[0];

export default function ShootoutPanel({ lm, userKey, setLm }: { lm: LiveMatch; userKey: 'home' | 'away'; setLm: (fn: (lm: LiveMatch) => void) => void }) {
  const so = lm.shootout!;
  const st = shootoutState(lm);
  const us = userKey === 'home' ? 0 : 1, them = 1 - us;
  const ours = so.order[us];
  const started = so.kicks.length > 0;
  const theirKey = userKey === 'home' ? 'away' : 'home';
  const habit = keeperHabit(lm, theirKey);
  const move = (i: number, d: number) => setLm((x) => { const o = [...x.shootout!.order[us]]; const j = i + d; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setShootoutOrder(x, userKey, o); });
  const last = so.kicks[so.kicks.length - 1];
  const nextOurs = st.next && st.next.side === us;
  const name = (id: string) => lm.players[id]?.name ?? '';
  return (
    <section className="pg-card so" aria-labelledby="so-h">
      <h2 className="pg-h" id="so-h">{tr('Penalty shootout')} · {st.score[0]}–{st.score[1]}</h2>
      <p className="so__live" role="status" aria-live="assertive">{last ? `${trMsg(last.text)} ${st.score[0]}–${st.score[1]}` : tr('It goes to penalties.')}</p>
      <div className="so__kicks" aria-hidden="true">
        {[0, 1].map((side) => (
          <div key={side} className="so__row">
            <span className="so__team">{side === 0 ? lm.home.name : lm.away.name}</span>
            {so.kicks.filter((k) => k.side === side).map((k, i) => <span key={i} className={'so__dot ' + (k.scored ? 'is-in' : 'is-out')} title={name(k.id)}>{k.scored ? '●' : '✕'}</span>)}
          </div>
        ))}
      </div>
      {lm.pens ? <p className="hm-note"><strong>{st.score[0] > st.score[1] ? lm.home.name : lm.away.name}</strong> {tr('win on penalties.')}</p> : (
        <>
          <p className="hm-note">{habit === 'early' ? tr('Their keeper tends to dive early: placement beats him more often.') : tr('Their keeper waits and reads the kick: power beats him more often.')}</p>
          {!started ? (
            <div>
              <h3 className="fd-label">{tr('Your order')}</h3>
              <ol className="so__order">
                {ours.slice(0, 11).map((id, i) => (
                  <li key={id}>
                    <span>{name(id)} <span className="fd-muted">· {tr('{0}% to score', { 0: Math.round(kickChance(lm, us as 0 | 1, id, 'place') * 100) })}</span></span>
                    <span className="so__btns">
                      <button type="button" className="fd-btn fd-btn--ghost fd-btn--sm" disabled={i === 0} aria-label={tr('Move {0} up', { 0: name(id) })} onClick={() => move(i, -1)}>↑</button>
                      <button type="button" className="fd-btn fd-btn--ghost fd-btn--sm" disabled={i === ours.length - 1} aria-label={tr('Move {0} down', { 0: name(id) })} onClick={() => move(i, 1)}>↓</button>
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
          {st.next ? (
            nextOurs ? (
              <div className="so__act">
                <span>{tr('{0} steps up.', { 0: surname(name(st.next.id!)) })}</span>
                {(['place', 'power'] as Aim[]).map((a) => (
                  <button key={a} type="button" className="fd-btn fd-btn--primary fd-btn--sm" onClick={() => setLm((x) => takeKick(x, a))}>{a === 'place' ? tr('Place it') : tr('Power it')}</button>
                ))}
              </div>
            ) : (
              <div className="so__act">
                <span>{tr('{0} for {1}.', { 0: surname(name(st.next.id!)), 1: them === 0 ? lm.home.name : lm.away.name })}</span>
                <button type="button" className="fd-btn fd-btn--secondary fd-btn--sm" onClick={() => setLm((x) => takeKick(x))}>{tr('Their kick')}</button>
              </div>
            )
          ) : null}
        </>
      )}
    </section>
  );
}
