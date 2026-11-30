/* The assistant's suggestion card on the live match screen (see engine/assistant.ts). A takes it, D dismisses it. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { advise, takeAdvice, type Advice } from '../engine/assistant';
import type { LiveMatch } from '../engine/live';
import { tr, trMsg } from '../i18n';

type SideKey = 'home' | 'away';
const KEY = 'fd-assistant';
export const assistantOn = () => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } };

export default function AssistantCard({ lm, sideKey, quality, setLive, paused }: {
  lm: LiveMatch; sideKey: SideKey; quality: number; paused: boolean;
  setLive: (fn: (prev: { fixtureId: string; lm: LiveMatch } | null) => { fixtureId: string; lm: LiveMatch } | null) => void;
}) {
  const [on, setOnState] = useState(assistantOn);
  const setOn = (v: boolean) => { setOnState(v); try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch { /* private mode */ } };
  const [skip, setSkip] = useState<Set<string>>(() => new Set());
  const [note, setNote] = useState('');
  const bucket = Math.floor(lm.minute / 5);
  const s = lm[sideKey];
  // looked at again every five minutes, or when something it depends on changes
  const advice = useMemo<Advice | undefined>(() => (on && !lm.done ? advise(lm, sideKey, quality, skip) : undefined), // eslint-disable-next-line react-hooks/exhaustive-deps
    [on, bucket, skip, lm.done, s.subsUsed, s.instr?.mentality, lm.score[0], lm.score[1], quality, sideKey]);
  const take = () => {
    if (!advice) return;
    let err: string | null = null;
    setLive((prev) => { if (!prev) return prev; const next = structuredClone(prev.lm); err = takeAdvice(next, sideKey, advice); return { ...prev, lm: next }; });
    setTimeout(() => setNote(err ? trMsg(err) : tr('Done: {0}.', { 0: trMsg(advice.text) })), 0);
    setSkip((x) => new Set(x).add(advice.id));
  };
  const dismiss = () => { if (advice) { setSkip((x) => new Set(x).add(advice.id)); setNote(''); } };
  const ref = useRef({ take, dismiss }); ref.current = { take, dismiss };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (paused || e.ctrlKey || e.metaKey || e.altKey || (t && ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName))) return;
      if (e.key.toLowerCase() === 'a') { ref.current.take(); e.preventDefault(); }
      else if (e.key.toLowerCase() === 'd') { ref.current.dismiss(); e.preventDefault(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [paused]);
  if (lm.done) return null;
  return (
    <section className="pg-card asst" aria-labelledby="asst-h">
      <div className="asst__head">
        <h2 className="pg-h" id="asst-h" style={{ margin: 0 }}>{tr('Assistant')}</h2>
        <label className="pg-row hm-note" style={{ margin: 0 }}><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} /> {tr('Suggestions')}</label>
      </div>
      <div role="status" aria-live="polite">
        {on && note && advice ? <p className="hm-note asst__note" style={{ margin: 0 }}>{note}</p> : null}
        {on && advice ? (
          <div className="asst__body">
            <p className="asst__text"><strong>{trMsg(advice.text)}</strong> <span className="fd-muted">{trMsg(advice.reason)}</span></p>
            <span className="pg-row"><button type="button" className="fd-btn fd-btn--primary fd-btn--sm" onClick={take}>{tr('Do it')} <kbd>A</kbd></button><button type="button" className="fd-btn fd-btn--secondary fd-btn--sm" onClick={dismiss}>{tr('Dismiss')} <kbd>D</kbd></button></span>
          </div>
        ) : on ? <p className="hm-note" style={{ margin: 0 }}>{note || tr('Nothing to suggest right now.')}</p> : null}
      </div>
    </section>
  );
}
