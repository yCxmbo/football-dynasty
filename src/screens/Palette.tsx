import { useEffect, useMemo, useRef, useState } from 'react';
import { FD } from '../ds';
import type { GameState } from '../engine/types';
import { pName } from '../engine/namesakes';
import { compInfo } from '../engine/competitions';
import type { NavItem } from './Frame';
import type { Screen } from './shared';
import { badgeUrl } from './badge';
import { tr } from '../i18n';

/* Search everything from anywhere (Ctrl+K or ⌘K, /, or the search button): screens, your players, any player in
   the world, clubs, competitions and a few actions. Type to filter, arrow keys to choose, Enter to go. */

export interface PaletteAction { id: string; label: string; hint?: string; run: () => void }
type Hit = { key: string; kind: 'screen' | 'action' | 'player' | 'club' | 'comp'; label: string; sub?: string; icon?: string; badge?: string; run: () => void };

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/** All the query's words appear (in any order); how well it matched, higher first. */
function score(text: string, q: string[]): number {
  if (!q.length) return 1;
  const t = fold(text);
  let s = 0;
  for (const w of q) {
    const i = t.indexOf(w);
    if (i < 0) return 0;
    s += i === 0 ? 3 : t[i - 1] === ' ' ? 2 : 1;
  }
  return s;
}

export default function Palette({ g, nav, actions, go, onClose }: { g: GameState; nav: NavItem[]; actions: PaletteAction[]; go: (s: Screen, id?: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [cur, setCur] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => { input.current?.focus(); }, []);
  // built once: the world's players and clubs with their folded names
  const players = useMemo(() => Object.values(g.players).filter((p) => g.clubs[p.clubId] || p.clubId === 'free').map((p) => ({ p, f: fold(pName(p)) })), [g.players, g.clubs]);
  const clubs = useMemo(() => Object.values(g.clubs).filter((c) => c.league || c.id === g.userClubId), [g.clubs, g.userClubId]);
  const hits = useMemo<Hit[]>(() => {
    const words = fold(q).split(/\s+/).filter(Boolean);
    const out: Array<Hit & { s: number }> = [];
    const close = (fn: () => void) => () => { onClose(); fn(); };
    for (const n of nav) {
      const s = score(`${tr(n.label)} ${n.label}`, words);
      if (s) out.push({ key: `s:${n.id}`, kind: 'screen', label: tr(n.label), sub: n.group ? tr(n.group) : undefined, icon: n.icon, ...(n.badge ? { badge: String(n.badge) } : {}), run: close(() => go(n.id as Screen)), s: s + 4 });
    }
    for (const a of actions) {
      const s = score(a.label, words);
      if (s) out.push({ key: `a:${a.id}`, kind: 'action', label: a.label, sub: a.hint, icon: 'sim', run: close(a.run), s: s + 3 });
    }
    if (words.length) {
      // players: yours first, then the best known elsewhere
      const ps = players.map(({ p, f }) => ({ p, s: score(f, words) })).filter((x) => x.s)
        .sort((a, b) => Number(b.p.clubId === g.userClubId) - Number(a.p.clubId === g.userClubId) || b.s - a.s || b.p.ability - a.p.ability).slice(0, 8);
      for (const { p, s } of ps) out.push({ key: `p:${p.id}`, kind: 'player', label: pName(p), sub: `${p.pos} · ${p.age} · ${g.clubs[p.clubId]?.name ?? tr('Free agent')}`, run: close(() => go('player', p.id)), s: s + (p.clubId === g.userClubId ? 2 : 0) });
      const cs = clubs.map((c) => ({ c, s: score(`${c.name} ${c.short}`, words) })).filter((x) => x.s).sort((a, b) => b.s - a.s || b.c.reputation - a.c.reputation).slice(0, 5);
      for (const { c, s } of cs) out.push({ key: `c:${c.id}`, kind: 'club', label: c.name, sub: g.world.countries.find((k) => k.id === c.country)?.name, run: close(() => go('club', c.id)), s: s + 1 });
      for (const comp of Object.values(g.comps)) {
        const name = compInfo(g, comp.id).name;
        const s = score(name, words);
        if (s) out.push({ key: `k:${comp.id}`, kind: 'comp', label: name, sub: tr('Competition'), icon: 'league-table', run: close(() => go('table', comp.id)), s });
      }
    }
    return out.sort((a, b) => b.s - a.s).slice(0, 14);
  }, [q, nav, actions, players, clubs, g, go, onClose]);
  useEffect(() => { setCur(0); }, [q]);
  useEffect(() => { list.current?.querySelector(`[data-i="${cur}"]`)?.scrollIntoView({ block: 'nearest' }); }, [cur]);
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { setCur((c) => Math.min(hits.length - 1, c + 1)); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { setCur((c) => Math.max(0, c - 1)); e.preventDefault(); }
    else if (e.key === 'Enter') { hits[cur]?.run(); e.preventDefault(); }
    else if (e.key === 'Escape') { onClose(); e.preventDefault(); e.stopPropagation(); }
  };
  const KIND: Record<Hit['kind'], string> = { screen: tr('Screen'), action: tr('Action'), player: tr('Player'), club: tr('Club'), comp: tr('Competition') };
  return (
    <div className="pal" role="presentation" onClick={onClose}>
      <div className="pal__box pg-card" role="dialog" aria-modal="true" aria-label={tr('Search')} onClick={(e) => e.stopPropagation()}>
        <div className="pal__field">
          <FD.Icon name="scouting" size={18} />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder={tr('Search screens, players, clubs…')}
            role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-activedescendant={hits[cur] ? `pal-${cur}` : undefined} aria-label={tr('Search screens, players, clubs…')} />
          <kbd className="pal__esc">Esc</kbd>
        </div>
        <ul className="pal__list" id="pal-list" role="listbox" ref={list} aria-label={tr('Results')}>
          {hits.map((h, i) => (
            <li key={h.key} id={`pal-${i}`} data-i={i} role="option" aria-selected={i === cur} className={'pal__hit' + (i === cur ? ' is-cur' : '')} onMouseMove={() => setCur(i)} onClick={h.run}>
              <span className="pal__icon" aria-hidden="true">
                {h.kind === 'club' ? <img className="club-badge" src={badgeUrl(g.clubs[h.key.slice(2)])} alt="" /> : h.kind === 'player' ? <span className="pal__pos">{g.players[h.key.slice(2)]?.pos}</span> : <FD.Icon name={h.icon ?? 'home'} size={18} />}
              </span>
              <span className="pal__text"><strong>{h.label}</strong>{h.sub ? <span className="fd-muted">{h.sub}</span> : null}</span>
              {h.badge ? <span className="fd-nav__badge">{h.badge}</span> : null}
              <span className="pal__kind fd-muted">{KIND[h.kind]}</span>
            </li>
          ))}
          {!hits.length ? <li className="pal__none hm-note" role="option" aria-selected="false" aria-disabled="true">{tr('Nothing found.')}</li> : null}
        </ul>
        <p className="pal__foot hm-note"><kbd>↑</kbd><kbd>↓</kbd> {tr('choose')} · <kbd>Enter</kbd> {tr('go')} · <kbd>Ctrl K</kbd> {tr('search from anywhere')}</p>
      </div>
    </div>
  );
}
