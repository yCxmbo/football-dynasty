/* Text-first live match (Settings, or the toggle on the match screen): a large score, the minute and the latest key
   event instead of the pitch, and a summary on demand. Whatever the view, key events (goals, cards, substitutions,
   injuries, half time and full time) are announced to screen readers one by one, not every pass and shot. */
import { useEffect, useRef, useState } from 'react';
import { minuteLabel, type LiveMatch } from '../engine/live';
import type { MatchEvent } from '../engine/types';
import { tr, trMsg } from '../i18n';

const KEY = 'fd-textmatch';
export const textMatchOn = () => { try { return localStorage.getItem(KEY) === 'on'; } catch { return false; } };
export const setTextMatch = (on: boolean) => { try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private mode */ } };

const KEY_TYPES = new Set(['goal', 'penalty', 'owngoal', 'red', 'yellow', 'sub', 'injury', 'whistle']);
export const isKeyEvent = (e: MatchEvent) => KEY_TYPES.has(e.type) && !!e.text;
const line = (e: MatchEvent) => `${minuteLabel(e.minute)}′ ${e.type === 'goal' || e.type === 'penalty' || e.type === 'owngoal' ? `${tr('Goal')}${e.score ? ` ${e.score[0]}–${e.score[1]}` : ''}. ` : ''}${trMsg(e.text)}`;

/** A summary of the match so far, as a short paragraph. */
export function matchSummary(lm: LiveMatch, names: [string, string]) {
  const goals = lm.events.filter((e) => e.type === 'goal' || e.type === 'penalty' || e.type === 'owngoal');
  const by = (side: 'home' | 'away') => goals.filter((e) => e.side === side).map((e) => `${e.player ?? ''} ${minuteLabel(e.minute)}′`).join(', ');
  const cards = lm.events.filter((e) => e.type === 'yellow' || e.type === 'red').length;
  const mins = Math.max(1, lm.minute), pos = Math.round(lm.stats.possession / mins);
  const parts = [
    tr('{0}′: {1} {2}–{3} {4}.', { 0: minuteLabel(lm.minute), 1: names[0], 2: lm.score[0], 3: lm.score[1], 4: names[1] }),
    by('home') ? tr('{0} scorers: {1}.', { 0: names[0], 1: by('home') }) : '',
    by('away') ? tr('{0} scorers: {1}.', { 0: names[1], 1: by('away') }) : '',
    tr('Shots {0}–{1}, expected goals {2}–{3}, possession {4}%–{5}%.', { 0: lm.stats.shots[0], 1: lm.stats.shots[1], 2: lm.stats.xg[0].toFixed(1), 3: lm.stats.xg[1].toFixed(1), 4: pos, 5: 100 - pos }),
    cards ? tr('{0} cards shown.', { 0: cards }) : '',
  ];
  return parts.filter(Boolean).join(' ');
}

/** Announces new key events (a polite live region, visually hidden). */
export function KeyEventAnnouncer({ lm }: { lm: LiveMatch }) {
  const seen = useRef(lm.events.length);
  const [said, setSaid] = useState('');
  useEffect(() => {
    const fresh = lm.events.slice(seen.current).filter(isKeyEvent);
    seen.current = lm.events.length;
    if (fresh.length) setSaid(fresh.map(line).join(' '));
  }, [lm.events.length, lm.events]);
  return <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{said}</p>;
}

/** The text-first view: score, minute, latest key event, and a summary on demand. */
export function TextMatch({ lm, names, onSummary }: { lm: LiveMatch; names: [string, string]; onSummary: () => void }) {
  const last = [...lm.events].reverse().find(isKeyEvent);
  return (
    <section className="pg-card tm" aria-labelledby="tm-h">
      <h2 className="sr-only" id="tm-h">{tr('Live match')}</h2>
      <p className="tm__score"><span>{names[0]}</span> <strong>{lm.score[0]}–{lm.score[1]}</strong> <span>{names[1]}</span></p>
      <p className="tm__min">{lm.done ? tr('Full time') : tr('Minute {0}', { 0: minuteLabel(lm.minute) })}</p>
      <p className="tm__last">{last ? line(last) : tr('Kick-off.')}</p>
      <div className="pg-row"><button type="button" className="fd-btn fd-btn--secondary" onClick={onSummary}>{tr('Summary')} <kbd>K</kbd></button></div>
    </section>
  );
}
