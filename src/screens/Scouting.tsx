import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { FD } from '../ds';
import TacticalSelect from './TacticalSelect';
import { addAssignment, assignmentLabel, assignments, dismiss, endAssignment, maxAssignments,chiefAssignmentCapacity,objectiveLabel, type RecruitmentObjective,type Assignment } from '../engine/network';
import { nationName } from '../engine/nations';
import { formatDate } from '../engine/fixtures';
import { fromCur } from '../store';
import { startScouting } from '../engine/transfers';
import { bidsFor } from './shared-transfers';
import { scoutFor,scoutPerMatchday,scoutSkill } from '../engine/staff';
import { MAX_SCOUTING, clubName, knowledgeOf, respondToBid, stopScouting, toggleShortlist, toggleTransferList, windowOpen } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { toCur } from '../store';
import type { Screen } from './shared';
import { PlayerRow, PlayerTable, WindowBanner } from './Transfers';
import { tr } from '../i18n';
import MetricCard from '../components/ui/MetricCard';

export default function Scouting({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const scouting = g.scouting.map((id) => g.players[id]).filter(Boolean);
  const shortlist = g.shortlist.map((id) => g.players[id]).filter((p) => p && p.clubId !== g.userClubId);
  const listed = g.transferListed.map((id) => g.players[id]).filter((p) => p && p.clubId === g.userClubId);
  const bids = bidsFor(g);
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}><div><h1 className="pg-title">{tr("Scouting")}</h1><p className="pg-sub">{tr("Your scouts can follow ")}{MAX_SCOUTING}{tr(" players at a time. Each matchday adds ")}{scoutPerMatchday(g)}% knowledge (your chief scout is rated {g.staff?.scout?.rating ?? 10}/20); at 100% you get a full report.</p></div><FD.Button variant="secondary" icon="transfers" onClick={() => go('transfers')}>{tr("Player search")}</FD.Button></div>
      <WindowBanner g={g} />
      <div className="recruit-metrics">
        <MetricCard label={tr("Scouting")} value={`${scouting.length}/${MAX_SCOUTING}`} tone="teal" />
        <MetricCard label={tr("Shortlist")} value={shortlist.length} />
        <MetricCard label={tr("Bids for your players")} value={bids.length} tone={bids.length ? "warning" : "default"} />
        <MetricCard label={tr("Your transfer list")} value={listed.length} />
      </div>
      <Network g={g} go={go} update={update} />
      <section>
        <h2 className="pg-h">{tr("Scouting")} · {scouting.length}/{MAX_SCOUTING}</h2>
        {scouting.length ? <div className="pg-card sc-list">{scouting.map((p) => (
          <div key={p.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{p.pos} · {p.age} · {clubName(g, p.clubId)}</span>
            <span className="recruit-knowledge"><span className="recruit-knowledge__track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, knowledgeOf(g, p)))}%` }} /></span><span>{knowledgeOf(g, p)}%</span></span>
            <FD.Button size="sm" variant="ghost" onClick={() => update((d) => stopScouting(d, p.id))}>{tr("Stop")}</FD.Button>
          </div>))}</div> : <div className="pg-card hm-note">{tr("Nobody is being scouted. Open a player from Transfers and choose “Scout”.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Shortlist")}</h2>
        {shortlist.length ? <PlayerTable>{shortlist.map((p) => (
          <PlayerRow key={p.id} g={g} p={p} go={go}>
            <span className="pg-row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
              <FD.Button size="sm" variant="ghost" onClick={() => update((d) => toggleShortlist(d, p.id))}>{tr("Remove")}</FD.Button>
              <FD.Button size="sm" variant="secondary" disabled={!windowOpen(g)} onClick={() => go('offer', p.id)}>{tr("Offer")}</FD.Button>
            </span>
          </PlayerRow>))}</PlayerTable> : <div className="pg-card hm-note">{tr("Your shortlist is empty.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Bids for your players")}</h2>
        {bids.length ? <div className="pg-card sc-list">{bids.map(({ b, p }) => (
          <div key={b.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{g.clubs[b.fromClubId].name} offer</span>
            <strong><FD.Money amount={toCur(b.fee, g.currency)} currency={g.currency} /></strong>
            <span className="fd-muted">value <FD.Money amount={toCur(p.value, g.currency)} currency={g.currency} /></span>
            <span className="pg-row"><FD.Button size="sm" variant="ghost" onClick={() => update((d) => respondToBid(d, b.id, false))}>{tr("Reject")}</FD.Button><FD.Button size="sm" onClick={() => update((d) => respondToBid(d, b.id, true))}>{tr("Accept")}</FD.Button></span>
          </div>))}</div> : <div className="pg-card hm-note">{tr("No open bids. Transfer-list players to attract offers.")}</div>}
      </section>
      <section>
        <h2 className="pg-h">{tr("Your transfer list")}</h2>
        {listed.length ? <div className="pg-card sc-list">{listed.map((p) => (
          <div key={p.id} className="sc-item">
            <button className="pg-link" onClick={() => go('player', p.id)}>{pName(p)}</button>
            <span className="fd-muted">{p.pos} · {p.age}</span>
            <span className="fd-muted">value <FD.Money amount={toCur(p.value, g.currency)} currency={g.currency} /></span>
            <FD.Button size="sm" variant="ghost" onClick={() => update((d) => toggleTransferList(d, p.id))}>{tr("Remove from list")}</FD.Button>
          </div>))}</div> : <div className="pg-card hm-note">{tr("No players listed. Use “Transfer list” on a player's profile.")}</div>}
      </section>
    </div>
  );
}

const POS = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];
const GRADE_TEXT = { A: 'A · top target', B: 'B · worth a look', C: 'C · depth' } as const;

/** Scout assignments and the players they recommend. */
function Network({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const n = g.network ?? { assignments: [], recs: [], seq: 0 };
  const [kind, setKind] = useState<Assignment['kind']>('brief');
  const [target, setTarget] = useState('');
  const [pos, setPos] = useState('');
  const [minAge,setMinAge]=useState(15);
  const [maxAge, setMaxAge] = useState(23);
  const [objective,setObjective]=useState<RecruitmentObjective>('any');
  const [scoutId,setScoutId]=useState('');
  const [maxPrice, setMaxPrice] = useState(() => toCur(g.clubs[g.userClubId].transferBudget, g.currency));
  const [weeks, setWeeks] = useState(8);
  const [msg, setMsg] = useState('');
  const cname = (c: string) => g.world.countries.find((x) => x.id === c)?.name ?? nationName(c);
  const countries = [...new Set(Object.values(g.clubs).filter((c) => c.league).map((c) => c.country))].sort((a, b) => cname(a).localeCompare(cname(b)));
  const leagues = g.world.leagues.slice().sort((a, b) => a.country.localeCompare(b.country) || a.tier - b.tier);
  const max = maxAssignments(g);
  const send = () => {
    const a={kind,scoutId:scoutId||undefined,target:kind==='brief'?undefined:target||(kind==='country'?countries[0]:leagues[0]?.id),brief:{...(pos?{pos}:{}),minAge,maxAge,maxPrice:fromCur(maxPrice,g.currency),objective}};
    const err = addAssignment(structuredClone(g), a, weeks);
    if (err) { setMsg(err); return; }
    setMsg('');setScoutId('');
    update((d) => { addAssignment(d, a, weeks); assignments(d); });
  };
  const recs = n.recs.filter((r) => g.players[r.playerId] && g.players[r.playerId].clubId !== g.userClubId);
  return (
    <section className="pg-card" aria-labelledby="net-h">
      <div className="talk__head"><h2 className="pg-h" id="net-h" style={{ margin: 0 }}>{tr("Scouting network")}</h2><span className="fd-muted talk__meta">{n.assignments.length}/{max} · {tr("Active assignments")}</span></div>
      {n.assignments.length ? (
        <ul className="net-list">{n.assignments.map((a) => (
          <li key={a.id}><strong>{assignmentLabel(g, a, cname)}</strong><span className="fd-muted">{scoutFor(g,a.scoutId)?.name??tr("Chief scout")} · {formatDate(a.until)} · {a.found} {tr("Recommendations")}</span><FD.Button size="sm" variant="ghost" onClick={() => update((d) => endAssignment(d, a.id))}>{tr("Recall")}</FD.Button></li>
        ))}</ul>
      ) : <p className="hm-note" style={{ marginTop: 0 }}>{tr("No scouts on assignment. Send one below: each reports weekly with the players who stood out.")}</p>}
      {n.assignments.length < max ? (
        <div className="net-form">
          <TacticalSelect label={tr("Assignment type")} value={kind} onChange={v=>{setKind(v as Assignment['kind']);setTarget('');}} options={[{value:'brief',label:tr("Worldwide")},{value:'country',label:tr("A country")},{value:'league',label:tr("A league")}]}/>
          {kind==='country'&&<TacticalSelect label={tr("Country")} value={target||countries[0]||''} onChange={setTarget} options={countries.map(c=>({value:c,label:cname(c)}))}/>}
          {kind==='league'&&<TacticalSelect label={tr("League")} value={target||leagues[0]?.id||''} onChange={setTarget} options={leagues.map(l=>({value:l.id,label:l.name+' ('+cname(l.country)+')'}))}/>}
          <TacticalSelect label={tr("Recruitment objective")} value={objective} onChange={v=>setObjective(v as RecruitmentObjective)} options={(['any','starter','prospect','depth'] as const).map(v=>({value:v,label:tr(objectiveLabel(v))}))}/>
          <TacticalSelect label={tr("Assigned scout")} value={scoutId} onChange={setScoutId} options={[{value:'',label:g.staff?.scout?.name??tr("Chief scout"),detail:n.assignments.filter(a=>!a.scoutId).length+'/'+chiefAssignmentCapacity(g)},...(g.recruitmentScouts??[]).filter(m=>!n.assignments.some(a=>a.scoutId===m.id)).map(m=>({value:m.id,label:m.name,detail:tr("Judging current ability")+' '+scoutSkill(m,'current')+' · '+tr("Judging potential")+' '+scoutSkill(m,'potential')}))]}/>
          <TacticalSelect label={tr("Position")} value={pos} onChange={setPos} options={[{value:'',label:tr("Any")},...POS.map(p=>({value:p,label:p}))]}/>
          <FD.Field label={tr("Minimum age")}><FD.NumberInput value={minAge} min={15} max={40} onChange={setMinAge} label={tr("Minimum age")}/></FD.Field>
          <FD.Field label={tr("Max age")}><FD.NumberInput value={maxAge} min={15} max={40} onChange={setMaxAge} label={tr("Maximum age")}/></FD.Field>
          <FD.Field label={tr("Max asking price")}><FD.MoneyInput value={maxPrice} onChange={setMaxPrice} currency={g.currency} label={tr("Maximum asking price")}/></FD.Field>
          <TacticalSelect label={tr("Weeks")} value={String(weeks)} onChange={v=>setWeeks(Number(v))} options={[4,8,12].map(w=>({value:String(w),label:w+' '+tr("Weeks")}))}/>
          <FD.Button icon="scouting" onClick={send}>{tr("Send a scout")}</FD.Button>
        </div>
      ) : null}
      {msg ? <p className="fd-warn" role="status">{tr(msg)}</p> : null}
      <h3 className="pg-h" style={{ marginTop: 14 }}>{tr("Recommendations")}</h3>
      {recs.length ? (
        <div className="fd-table-wrap"><table className="fd-table">
          <thead><tr>{['Player', 'Club', 'Pos', 'Age', 'Scout says', '', ''].map((c, i) => <th key={i} scope="col" className={i === 3 ? 'fd-num' : undefined}><span className="fd-th">{c}</span></th>)}</tr></thead>
          <tbody>{recs.map((r) => {
            const p = g.players[r.playerId];
            return (
              <tr key={r.playerId} className="fx-click" onClick={() => go('player', p.id)}>
                <td><strong>{pName(p)}</strong></td><td className="fd-muted">{g.clubs[p.clubId]?.name ?? tr("Free agent")}</td><td><span className="fd-pos">{p.pos}</span></td><td className="fd-num">{p.age}</td>
                <td><span className={`net-grade net-grade--${r.grade}`}>{GRADE_TEXT[r.grade]}</span> <span className="fd-muted">{tr(r.why)}</span>{r.scoutName&&<div className="fd-muted">{r.scoutName} · {tr("Known")} {knowledgeOf(g,p)}%</div>}</td>
                <td className="fd-muted">{formatDate(r.date)}</td>
                <td onClick={(e) => e.stopPropagation()}><span className="pg-row" style={{ justifyContent: 'flex-end', flexWrap: 'nowrap' }}>
                  <FD.Button size="sm" variant="ghost" onClick={() => update((d) => { if (!d.shortlist.includes(p.id)) d.shortlist.push(p.id); dismiss(d, p.id); })}>{tr("Shortlist")}</FD.Button>
                  <FD.Button size="sm" variant="ghost" onClick={()=>{const err=startScouting(structuredClone(g),p.id);if(err){setMsg(err);return;}setMsg('');update(d=>{startScouting(d,p.id);});}}>{tr("Scout fully")}</FD.Button>
                  <FD.Button size="sm" variant="ghost" onClick={() => update((d) => dismiss(d, p.id))} aria-label={`Dismiss ${pName(p)}`}>×</FD.Button>
                </span></td>
              </tr>
            );
          })}</tbody>
        </table></div>
      ) : <p className="hm-note" style={{ margin: 0 }}>{tr("No recommendations yet. Scouts report once a week.")}</p>}
    </section>
  );
}
