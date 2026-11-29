import { useState } from 'react';
import { FD } from '../ds';
import { leagueScale, squadOf, youthScale } from '../engine/game';
import type { GameState, Squad as SquadName } from '../engine/types';
import { toCur } from '../store';
import type { Screen } from './shared';
import { leagueLabel } from './comp-ui';
import { loanedOut, loanReport, recall } from '../engine/loans';
import { windowOpen } from '../engine/transfers';
import SquadDynamics from './SquadDynamics';
import SquadTable from './SquadTable';
import { available } from '../engine/match';

type Tab = SquadName | 'Dynamics' | 'Loans';
const TABS: Tab[] = ['First team', 'U21', 'U18', 'Dynamics', 'Loans'];
export default function Squad({ g, go, update, initialTab }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void; initialTab?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.includes(initialTab as Tab) ? (initialTab as Tab) : 'First team');
  const all = squadOf(g, g.userClubId);
  const list = all.filter((p) => p.squad === (tab === 'Dynamics' || tab === 'Loans' ? 'First team' : tab));
  const wageBill = all.reduce((s, p) => s + p.wage, 0);
  const avgAge = list.reduce((s, p) => s + p.age, 0) / Math.max(1, list.length);
  const scale = tab === 'First team' ? leagueScale(g) : youthScale();
  return (
    <div>
      <div className="pg-head">
        <div>
          <h1 className="pg-title">Squad</h1>
          <p className="pg-sub">{list.length} players · average age {avgAge.toFixed(1)} · club wage bill <FD.Money amount={toCur(wageBill, g.currency)} currency={g.currency} perWeek /></p>
        </div>
        <div className="fd-seg" role="tablist" aria-label="Squad">
          {TABS.map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} className={'fd-seg__opt' + (tab === t ? ' is-on' : '')} onClick={() => setTab(t)}>{t}</button>
          ))}
        </div>
      </div>
      {tab === 'Loans' ? <Loans g={g} go={go} update={update} /> : tab === 'Dynamics' ? <SquadDynamics g={g} go={go} update={update} /> : <>
      <SquadSummary g={g} list={list} scale={scale} youth={tab !== 'First team'} />
      <p className="pg-h">Stars compared to: {tab === 'First team' ? leagueLabel(g, g.clubs[g.userClubId].league) : 'youth level'} · click a player for the full profile · click a heading to sort</p>
      <SquadTable key={tab} g={g} players={list} scale={scale} youth={tab !== 'First team'} onSelect={(id) => go('player', id)} />
      </>}
    </div>
  );
}

/** Your players out on loan: how each is getting on since he went, with a recall when a window is open. */
function Loans({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const out = loanedOut(g);
  const [msg, setMsg] = useState('');
  const open = windowOpen(g);
  if (!out.length) return <div className="pg-card pg-empty">Nobody is out on loan. Send young or fringe players out from their profile (Loan out) while a window is open, so they get games.</div>;
  return (
    <section className="pg-card">
      <h2 className="pg-h">Out on loan</h2>
      {msg ? <p className="fd-warn" role="status">{msg}</p> : null}
      <div className="cr-wrap">
        <table className="fd-mini ln-table">
          <thead><tr><th>Player</th><th className="ln-opt">Club</th><th className="fd-num">Games</th><th className="fd-num ln-opt">Gls</th><th className="fd-num ln-opt">Ast</th><th className="fd-num ln-opt">Avg</th><th className="fd-num">Ability</th><th>Report</th><th><span className="sr-only">Recall</span></th></tr></thead>
          <tbody>{out.map((p) => {
            const r = loanReport(g, p);
            return (
              <tr key={p.id}>
                <td><button type="button" className="pg-link" style={{ textDecoration: 'none' }} onClick={() => go('player', p.id)}>{p.name}</button> <span className="fd-muted">{p.pos}, {p.age}</span><span className="ln-club fd-muted">{g.clubs[p.clubId]?.name}</span></td>
                <td className="ln-opt">{g.clubs[p.clubId]?.name}</td>
                <td className="fd-num">{r.apps} / {r.games}</td>
                <td className="fd-num ln-opt">{r.goals}</td><td className="fd-num ln-opt">{r.assists}</td>
                <td className="fd-num ln-opt">{r.rating ? r.rating.toFixed(1) : '–'}</td>
                <td className="fd-num">{r.abilityChange === undefined ? '–' : r.abilityChange > 0 ? `▲ ${r.abilityChange}` : r.abilityChange < 0 ? `▼ ${-r.abilityChange}` : 'same'}</td>
                <td className={r.suggestRecall ? 'pred-down' : r.verdict === 'First choice' ? 'pred-up' : undefined}>{r.verdict}{r.suggestRecall ? ' · recall?' : ''}</td>
                <td><FD.Button size="sm" variant="ghost" disabled={!open} title={open ? undefined : 'Recalls only while a transfer window is open'} onClick={() => { const e = recall(structuredClone(g), p.id); if (!e) update((d) => { recall(d, p.id); }); setMsg(e ?? ''); }}>Recall</FD.Button></td>
              </tr>
            );
          })}</tbody>
        </table>
      </div>
      <p className="hm-note" style={{ marginTop: 8 }}>Since each loan began. Games are his loan club's matches; Ability is the change since he left. {open ? '' : 'Recalls are possible only while a transfer window is open.'} A report comes to your inbox on the first of each month.</p>
    </section>
  );
}

const DEPTH: Array<[string, string[]]> = [['Goalkeepers', ['GK']], ['Centre-backs', ['CB']], ['Full-backs', ['LB', 'RB']], ['Defensive mid', ['DM']], ['Central mid', ['CM']], ['Attacking mid', ['AM']], ['Wingers', ['LW', 'RW']], ['Strikers', ['ST']]];

/** Depth at each position (how many, and how good the best two are) and the squad's state at a glance. */
function SquadSummary({ g, list, scale, youth }: { g: GameState; list: import('../engine/types').Player[]; scale: { low: number; high: number }; youth: boolean }) {
  const out = list.filter((p) => !available(p)).length;
  const expiring = list.filter((p) => p.contractEnd <= g.year).length;
  const tired = list.filter((p) => (p.condition ?? 100) < 75).length;
  const unhappy = list.filter((p) => p.morale === 'low').length;
  return (
    <section className="sq-summary">
      <div className="sq-depth" aria-label="Depth by position">
        {DEPTH.map(([label, pos]) => {
          const ps = list.filter((p) => pos.includes(p.pos)).sort((a, b) => b.ability - a.ability);
          const thin = !youth && ps.length < (({ GK: 2, CB: 3, CM: 3, ST: 2 } as Record<string, number>)[pos[0]] ?? (pos.length > 1 ? 3 : 1));
          return (
            <div key={label} className={'sq-depth__cell' + (thin ? ' is-thin' : '')}>
              <span className="fd-label">{label}</span>
              <span className="sq-depth__n">{ps.length}{thin ? <span className="fd-tag fd-tag--warn">Thin</span> : null}</span>
              {ps[0] ? <FD.StarRating ability={ps[0].ability} scale={scale} youth={youth} size={11} /> : <span className="fd-muted">Nobody</span>}
              <span className="sq-depth__who">{ps.slice(0, 2).map((p) => p.name.split(' ').slice(-1)[0]).join(', ')}</span>
            </div>
          );
        })}
      </div>
      <div className="sq-facts">
        <span><strong>{out}</strong> unavailable</span>
        <span><strong>{tired}</strong> under 75% fit</span>
        <span><strong>{unhappy}</strong> unhappy</span>
        {!youth ? <span><strong>{expiring}</strong> contracts ending this season</span> : null}
      </div>
    </section>
  );
}
