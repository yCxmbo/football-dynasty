import { describe as describeWeather } from '../engine/weather';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { minuteLabel, type LiveMatch } from '../engine/live';
import type { MatchEvent } from '../engine/types';
import { tr, trMsg } from '../i18n';
import { isShotChance, PITCH_L, PITCH_W, PitchSim, type Side } from './pitchsim';

/* A top-down view of the live match. The players and the ball move all the time (pitchsim.ts): passing, pressing,
   tackles, and the engine's goals, saves and chances played out as attacks. It is a picture of the match; it never
   changes the result. */

// How fast the picture runs at each match speed (match seconds per real second).
const PACE: Record<string, number> = { '1': 1, '2': 1.45, '4': 2.3 };
const FLASH_ONLY: Partial<Record<MatchEvent['type'], string>> = { red: 'Sent off', yellow: 'Booked', sub: 'Substitution', injury: 'Injury' };
const pct = (v: number, of: number) => `${(v / of) * 100}%`;

export default function MatchPitch({ lm, userSide, speed, names }: { lm: LiveMatch; userSide: Side; speed: string; names: [string, string] }) {
  const reduced = typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const homeShare = () => (lm.minute > 0 ? lm.stats.possession / Math.max(1, lm.minute) / 100 : 0.5);
  const teams = () => ({
    home: { ids: lm.home.xi, formation: lm.home.formation, defFormation: lm.home.defFormation },
    away: { ids: lm.away.xi, formation: lm.away.formation, defFormation: lm.away.defFormation },
  });
  const simRef = useRef<PitchSim | null>(null);
  if (!simRef.current) { const s = new PitchSim(); const t = teams(); s.sync(t.home, t.away, homeShare()); s.kickoff(lm.minute > 45 ? 'away' : 'home'); simRef.current = s; }
  const sim = simRef.current;
  const dotEls = useRef(new Map<string, HTMLSpanElement>());
  const ballEl = useRef<HTMLSpanElement>(null), shadowEl = useRef<HTMLSpanElement>(null);
  const seen = useRef(lm.events.length);
  const half = useRef(lm.minute > 45 ? 2 : 1);
  const [flash, setFlash] = useState<{ text: string; goal: boolean; id: number } | null>(null);
  const shownFlash = useRef(0);
  const paused = speed === 'pause' || lm.done;

  const paint = useCallback(() => {
    for (const p of sim.players.values()) {
      const el = dotEls.current.get(p.id);
      if (el) { el.style.left = pct(p.x, PITCH_L); el.style.top = pct(p.y, PITCH_W); }
    }
    const b = sim.ball;
    if (ballEl.current) { ballEl.current.style.left = pct(b.x, PITCH_L); ballEl.current.style.top = pct(b.y - b.h * 0.9, PITCH_W); ballEl.current.style.setProperty('--h', String(Math.min(1, b.h / 5))); }
    if (shadowEl.current) { shadowEl.current.style.left = pct(b.x, PITCH_L); shadowEl.current.style.top = pct(b.y, PITCH_W); }
    const f = sim.flash;
    if (f && f.id !== shownFlash.current) {
      shownFlash.current = f.id;
      if (f.kind !== 'goalkick') setFlash({ text: f.kind === 'goal' ? 'GOAL!' : f.kind === 'save' ? tr("Saved") : tr("Chance"), goal: f.kind === 'goal', id: f.id });
    }
  }, [sim]);

  // substitutions, red cards, tactic changes, possession
  useEffect(() => { const t = teams(); sim.sync(t.home, t.away, homeShare()); }, [lm]); // eslint-disable-line react-hooks/exhaustive-deps

  // the second half kicks off with the other side
  useEffect(() => { if (lm.minute > 45 && half.current === 1) { half.current = 2; sim.kickoff('away'); paint(); } }, [lm.minute, sim, paint]);

  // the engine's moments: goals, saves and shots wide play out on the pitch; cards and changes get a label
  useEffect(() => {
    const fresh = lm.events.slice(seen.current);
    seen.current = lm.events.length;
    for (const e of fresh) {
      if (!e.side) continue;
      if (e.type === 'goal' || e.type === 'penalty' || e.type === 'owngoal') sim.event('goal', e.side);
      else if (e.type === 'save') sim.event('save', e.side === 'home' ? 'away' : 'home'); // a save is reported for the keeper's side
      else if (e.type === 'chance' && isShotChance(e.text)) sim.event('wide', e.side);
      else if (FLASH_ONLY[e.type]) setFlash({ text: tr(FLASH_ONLY[e.type]!), goal: false, id: -lm.events.indexOf(e) - 1 });
    }
  }, [lm.events.length]); // eslint-disable-line react-hooks/exhaustive-deps

  // the run of play
  useEffect(() => {
    let raf = 0, last = performance.now(), sincePaint = 0;
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!paused) sim.step(dt * (PACE[speed] ?? 1));
      sincePaint += dt;
      // with reduced motion the picture updates once a second instead of moving smoothly
      if (!reduced || sincePaint >= 1) { paint(); sincePaint = 0; }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, speed, sim, paint, reduced]);

  useLayoutEffect(paint);
  useEffect(() => { if (!flash) return; const t = window.setTimeout(() => setFlash(null), 1700); return () => window.clearTimeout(t); }, [flash]);

  const setDot = (id: string) => (el: HTMLSpanElement | null) => { if (el) dotEls.current.set(id, el); else dotEls.current.delete(id); };
  const last = [...lm.events].reverse().find((e) => e.side);
  const dots: Array<{ id: string; side: Side; gk: boolean; num: number }> = [];
  for (const side of ['home', 'away'] as const) lm[side].xi.forEach((id, i) => { if (id) dots.push({ id, side, gk: i === 0, num: lm.players[id]?.number ?? 0 }); });

  return (
    <section className="pg-card mp" aria-label={tr("Pitch view")}>
      <div className={'mp__pitch' + (reduced ? ' is-still' : '') + (lm.cond ? ` is-${lm.cond.weather.replace(' ', '-')}` : '')} role="img" aria-label={`${names[0]} ${lm.score[0]}, ${names[1]} ${lm.score[1]}, ${lm.minute} minutes. ${last?.text ?? ''}`}>
        <span className="mp__line mp__line--half" /><span className="mp__circle" /><span className="mp__spot" />
        <span className="mp__box mp__box--l" /><span className="mp__box mp__box--r" /><span className="mp__six mp__six--l" /><span className="mp__six mp__six--r" />
        <span className="mp__goal mp__goal--l" /><span className="mp__goal mp__goal--r" />
        {dots.map((d) => (
          <span key={d.id} ref={setDot(d.id)} className={`mp__dot ${d.side === userSide ? 'is-us' : 'is-them'}${d.gk ? ' is-gk' : ''}`}>{d.num}</span>
        ))}
        <span className="mp__shadow" ref={shadowEl} />
        <span className="mp__ball" ref={ballEl} />
        {flash ? <span className={`mp__flash mp__flash--${flash.goal ? 'goal' : 'event'}`} key={flash.id}>{flash.text}</span> : null}
        <span className="mp__score">{minuteLabel(lm.minute)}′ · {lm.score[0]}–{lm.score[1]}</span>
      </div>
      {lm.cond ? <p className="mp__cond">{trMsg(describeWeather(lm.cond))}{lm.referee ? ` · ${tr('Referee: {0}', { 0: lm.referee.name })}` : ''}</p> : null}
      <p className="mp__ticker" aria-live="polite">{last ? <><strong>{minuteLabel(last.minute)}′</strong> {trMsg(last.text)}</> : tr("Kick-off.")}</p>
    </section>
  );
}
