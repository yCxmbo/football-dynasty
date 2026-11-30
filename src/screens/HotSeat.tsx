/* Two managers, one save: adding or removing the second manager (Settings), the hand-over screen between turns,
   and whose turn it is (top bar). */
import { useEffect, useMemo, useRef, useState } from 'react';
import { FD } from '../ds';
import { addManager } from '../engine/game';
import { hotSeat, removeSecondManager } from '../engine/humans';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';

/** Settings: add a second manager at another club, or remove them. */
export function HotSeatRow({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const hs = hotSeat(g);
  const clubs = useMemo(() => Object.values(g.clubs).filter((c) => c.league && c.id !== g.userClubId).sort((a, b) => b.reputation - a.reputation), [g.clubs, g.userClubId]);
  const [club, setClub] = useState(clubs[0]?.id ?? '');
  const [name, setName] = useState('');
  const [sure, setSure] = useState(false);
  if (hs) {
    const other = hs.humans.find((_, i) => i !== hs.active)!;
    return (
      <div className="st__row"><div><strong>{tr('Second manager')}</strong>
        <p>{tr('{0} manages {1} on this save. Each day, both of you take a turn before the game moves on.', { 0: other.managerName, 1: g.clubs[other.clubId]?.name ?? '' })}</p></div>
        {sure ? <span className="pg-row"><FD.Button variant="secondary" onClick={() => setSure(false)}>{tr('Keep')}</FD.Button><FD.Button onClick={() => update((d) => removeSecondManager(d))}>{tr('Remove {0}', { 0: other.managerName })}</FD.Button></span>
          : <FD.Button variant="secondary" onClick={() => setSure(true)}>{tr('Remove')}</FD.Button>}
      </div>
    );
  }
  return (
    <div className="st__row hs-add"><div><strong>{tr('Second manager')}</strong>
      <p>{tr('Share this save with a friend on the same device: they take over another club and you take turns, a day at a time. The computer leaves both clubs alone.')}</p>
      <div className="hs-add__form">
        <label className="hs-add__field"><span className="fd-label">{tr('Their name')}</span><span className="fd-input"><input value={name} onChange={(e) => setName(e.target.value)} placeholder={tr('Name')} /></span></label>
        <label className="hs-add__field"><span className="fd-label">{tr('Their club')}</span>
          <select className="fd-input" value={club} onChange={(e) => setClub(e.target.value)}>{clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      </div></div>
      <FD.Button disabled={!name.trim() || !club} onClick={() => update((d) => addManager(d, club, name.trim()))}>{tr('Add manager')}</FD.Button>
    </div>
  );
}

/** Between turns: the device changes hands. */
export function Handover({ g, onStart }: { g: GameState; onStart: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const unread = g.inbox.filter((m) => m.unread).length;
  return (
    <div className="hs-over" role="dialog" aria-modal="true" aria-labelledby="hs-h">
      <div className="hs-over__box pg-card">
        <span className="fd-label">{g.clubs[g.userClubId]?.name}</span>
        <h2 className="pg-title" id="hs-h">{tr("{0}'s turn", { 0: g.managerName })}</h2>
        <p className="hm-note">{tr('Pass the device to {0}.', { 0: g.managerName })} {unread === 1 ? tr('An unread message is waiting.') : unread ? tr('{0} unread messages are waiting.', { 0: unread }) : ''}</p>
        <button ref={ref} type="button" className="fd-btn fd-btn--primary" onClick={onStart}>{tr('Start my turn')}</button>
      </div>
    </div>
  );
}

/** The top bar's note of whose turn it is. */
export function TurnChip({ g }: { g: GameState }) {
  if (!hotSeat(g)) return null;
  return <span className="hs-chip" title={tr('Two managers on this save')}>{tr("{0}'s turn", { 0: g.managerName })}</span>;
}
