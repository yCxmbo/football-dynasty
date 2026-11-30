/* Squad → Registration: your lists for each competition with registration rules (your league, and continental
   football if you are in it), checked against the real rules, editable while your transfer window is open. */
import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { autoList, checkList, clubTrained, compsFor, countryTrained, describeRules, isDomestic, isEU, isFree, listFor, rulesFor, setList } from '../engine/registration';
import { squadOf } from '../engine/index';
import { openWindow } from '../engine/windows';
import { compInfo } from '../engine/competitions';
import type { GameState } from '../engine/types';
import { tr, trMsg } from '../i18n';
import type { Screen } from './shared';

export function RegistrationCard({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const [note, setNote] = useState('');
  const club = g.clubs[g.userClubId];
  const comps = compsFor(g, g.userClubId);
  const open = g.matchday === 1 || !!openWindow(g, club?.country);
  if (!comps.length) return <section className="pg-card"><p className="hm-note" style={{ margin: 0 }}>{tr('Your competitions have no squad registration rules.')}</p></section>;
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <p className="hm-note" style={{ margin: 0 }}>{open ? tr('Lists can be changed until your transfer window closes; then they are frozen (completed or trimmed automatically if a rule is broken). A player not registered can’t play in that competition until the next window.') : tr('The window is shut: these lists are frozen until the next one opens.')}</p>
      <p className="sr-only" role="status">{note}</p>
      {comps.map((comp) => {
        const r = rulesFor(g, comp)!;
        const listed = r.max !== undefined || r.nonEUMax !== undefined || r.foreignMax !== undefined || r.dpMax !== undefined;
        const list = listFor(g, comp, g.userClubId) ?? [];
        const players = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team').sort((a, b) => b.ability - a.ability);
        const senior = players.filter((p) => !isFree(g, p, r, g.userClubId));
        const free = players.length - senior.length;
        const check = checkList(g, g.userClubId, r, listed ? list : senior.map((p) => p.id));
        const toggle = (id: string, on: boolean) => update((d) => {
          const cur = listFor(d, comp, d.userClubId) ?? [];
          const next = on ? [...cur, id] : cur.filter((x) => x !== id);
          if (on && !checkList(d, d.userClubId, r, next).ok) { setNote(tr('That would break a rule: take someone off the list first.')); return; }
          setList(d, comp, d.userClubId, next);
          setNote(tr('{0} registered', { 0: next.length }));
        });
        return (
          <section key={comp} className="pg-card reg" aria-labelledby={`reg-${comp}`}>
            <h2 className="pg-h" id={`reg-${comp}`}>{compInfo(g, comp).name} · {tr(r.name)}</h2>
            <ul className="reg__rules">{describeRules(r).map((x) => <li key={x}>{trMsg(x)}</li>)}</ul>
            <dl className="reg__counts">
              {check.lines.map((l) => (
                <div key={l.label} className={'reg__count' + (l.bad ? ' is-bad' : '')}>
                  <dt>{tr(l.label)}</dt>
                  <dd><strong>{l.have}</strong> {l.min ? tr('of at least {0}', { 0: l.limit }) : tr('of {0}', { 0: l.limit })}{l.bad ? <span className="reg__bad"> · {l.min ? tr('short') : tr('over the limit')}</span> : null}</dd>
                </div>
              ))}
            </dl>
            {free ? <p className="hm-note">{tr('{0} younger players don’t need registering.', { 0: free })}</p> : null}
            {listed ? (
              <>
                {open ? <button type="button" className="fd-btn fd-btn--secondary fd-btn--sm" onClick={() => update((d) => { const ids = autoList(d, d.userClubId, r); setList(d, comp, d.userClubId, ids); setNote(tr('{0} registered', { 0: ids.length })); })}>{tr('Pick the best valid list')}</button> : null}
                <ul className="reg__list">
                  {senior.map((p) => {
                    const on = list.includes(p.id);
                    const tags = [clubTrained(g, p, g.userClubId) ? tr('club-trained') : countryTrained(g, p, club.country) ? tr('trained in the country') : '', !isDomestic(p, club.country) ? (isEU(p) ? tr('foreign (EU)') : tr('non-EU')) : '', r.dpWage && p.wage >= r.dpWage ? tr('designated player') : ''].filter(Boolean);
                    return (
                      <li key={p.id} className={'reg__row' + (on ? '' : ' is-out')}>
                        <label>
                          <input type="checkbox" checked={on} disabled={!open} onChange={(e) => toggle(p.id, e.target.checked)} />
                          <span><button type="button" className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button> <span className="fd-muted">{p.pos} · {p.age}{tags.length ? ` · ${tags.join(' · ')}` : ''}</span></span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </>
            ) : <p className="hm-note">{tr('No list to register here: the rule is checked on your whole squad.')}</p>}
          </section>
        );
      })}
    </div>
  );
}
