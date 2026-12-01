import { pName } from '../engine/namesakes';
import { judge, starScale } from '../engine/judging';
import { useEffect, useRef, useState } from 'react';
import { FD } from '../ds';
import { AUTO_SIGN, MAX_REGIONS, MAX_SIGN, regionFee, setRegions, togglePick, verdict } from '../engine/youth';
import { nationName } from '../engine/nations';
import { toCur } from '../store';
import { squadOf} from '../engine/game';
import type { GameState } from '../engine/types';
import type { Screen } from './shared';
import YouthLeagues from './YouthLeagues';
import { tr } from '../i18n';

export default function Youth({ g, go, onPromote, update }: { g: GameState; go: (s: Screen, id?: string) => void; onPromote: (id: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const mine = squadOf(g, g.userClubId);
  const ft = mine.filter((p) => p.squad === 'First team').map((p) => p.ability).sort((a, b) => a - b);
  const fringe = ft[Math.floor(ft.length * 0.25)] ?? 100; // a back-up first-teamer's level
  const row = (p: typeof mine[number]) => ({
    id: p.id, name: p.name, pos: p.pos, age: p.age, ability: p.ability, potential: judge(g, p).pa, knowledge: 100,
    readiness: p.ability >= fringe - 5 ? 'ready' : p.ability >= fringe - 25 && judge(g, p).pa >= fringe + 10 ? 'soon' : 'not',
  });
  // the academy's tables scroll sideways on a phone: make them reachable by keyboard
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    wrap.current?.querySelectorAll<HTMLElement>('.fd-table').forEach((t, i) => {
      if (t.scrollWidth > t.clientWidth) { t.tabIndex = 0; t.setAttribute('role', 'region'); t.setAttribute('aria-label', tr("Academy squad table {0}", { 0: i + 1 })); }
    });
  });
  const squads = { U21: mine.filter((p) => p.squad === 'U21').sort((a, b) => b.ability - a.ability).map(row), U18: mine.filter((p) => p.squad === 'U18').sort((a, b) => b.ability - a.ability).map(row) };
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Academy")}</h1><p className="pg-sub">{tr("Youth players (U18, U21, youth contracts) have silver stars. Promote them to the first team to sign a professional contract.")}</p></div>
      </div>
      {g.clubs[g.userClubId]?.league ? <YouthLeagues g={g} go={go} /> : null}
      <Intake g={g} update={update} />
      <div ref={wrap}><FD.YouthAcademy squads={squads} scale={starScale(g)} intake={{ date: tr('Start of next season'), outlook: g.youth ? tr("{0} chosen of {1} candidates", { 0: g.youth.picked.length || AUTO_SIGN, 1: g.youth.candidates.length }) : 'Candidates presented about six weeks before the season ends' }} onPromote={(p: { id: string }) => onPromote(p.id)} /></div>
      <p className="hm-note">{tr("Tip: click a name in the Squad screen (U21 or U18 tab) for the full profile. ")}<button className="pg-link" onClick={() => go('squad')}>{tr("Open squad")}</button></p>
    </div>
  );
}

/** Next season's candidates (choose who to sign) and youth scouting regions. */
function Intake({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [msg, setMsg] = useState('');
  const y = g.youth;
  const regions = g.youthRegions ?? [];
  const nations = [...new Set(Object.values(g.players).filter((p) => p.squad === 'First team').map((p) => p.nationality))].sort((a, b) => nationName(a).localeCompare(nationName(b)));
  const fee = regionFee(g);
  return (
    <section className="pg-card" aria-labelledby="intake-h">
      <div className="talk__head"><h2 className="pg-h" id="intake-h" style={{ margin: 0 }}>{tr("Youth recruitment")}</h2>
        <span className="fd-muted talk__meta">{y ? `${y.picked.length}/${MAX_SIGN} chosen` : tr("Candidates arrive about six weeks before the season ends")}</span></div>
      <div className="yi-regions">
        <span className="fd-label">{tr("Youth scouting abroad")}</span>
        {[0, 1].slice(0, MAX_REGIONS).map((k) => (
          <select key={k} className="fd-input" value={regions[k] ?? ''} aria-label={tr("Youth scouting region {0}", { 0: k + 1 })} onChange={(e) => { const n = [...regions]; n[k] = e.target.value; update((d) => setRegions(d, n.filter(Boolean))); }}>
            <option value="">{k === 0 ? tr("None") : tr("No second region")}</option>
            {nations.filter((c) => c === regions[k] || !regions.includes(c)).map((c) => <option key={c} value={c}>{nationName(c)}</option>)}
          </select>
        ))}
        <span className="hm-note" style={{ margin: 0 }}>{tr("Each region costs ")}{FD.formatMoney(toCur(fee, g.currency), g.currency)}{tr(" a year and brings better prospects from there into your intake.")}</span>
      </div>
      {y ? (
        <>
          <ul className="yi-comments">{y.comments.map((c, i) => <li key={i}>“{c}”</li>)}</ul>
          <div className="fd-table-wrap"><table className="fd-table">
            <thead><tr>{['', 'Candidate', 'Pos', 'Age', 'Nation', 'Head of youth says'].map((c, i) => <th key={i} scope="col"><span className="fd-th">{c}</span></th>)}</tr></thead>
            <tbody>{y.candidates.map((p) => {
              const on = y.picked.includes(p.id);
              return (
                <tr key={p.id} className={on ? 'is-selected' : undefined}>
                  <td><input type="checkbox" checked={on} aria-label={`Sign ${pName(p)}`} onChange={() => { const e = togglePick(structuredClone(g), p.id); if (e) { setMsg(e); return; } setMsg(''); update((d) => { togglePick(d, p.id); }); }} /></td>
                  <td><strong>{pName(p)}</strong></td><td><span className="fd-pos">{p.pos}</span></td><td>{p.age}</td><td className="fd-muted">{nationName(p.nationality)}</td>
                  <td><span className={`net-grade net-grade--${judge(g, p).pa >= 145 ? 'A' : judge(g, p).pa >= 115 ? 'B' : 'C'}`}>{verdict(p)}</span></td>
                </tr>
              );
            })}</tbody>
          </table></div>
          {msg ? <p className="fd-warn" role="status">{msg}</p> : null}
          <p className="hm-note" style={{ marginBottom: 0 }}>{tr("Tick up to ")}{MAX_SIGN}. They join the U18s when the season turns; if you tick nobody, the best {AUTO_SIGN}{tr(" are signed for you.")}</p>
        </>
      ) : null}
    </section>
  );
}
