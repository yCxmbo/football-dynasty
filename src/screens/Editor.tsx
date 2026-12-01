import { useEffect, useMemo, useState } from 'react';
import { isPaCode, paRange } from '../engine/potential';
import { FD } from '../ds';
import { ATTRIBUTE_GROUPS } from '../engine/ratings';
import { editCareer, editClub, editPlayer } from '../engine/editor';
import { BADGES, MGR_ATTRS, profileOf, type Badge } from '../engine/manager';
import { FREE_AGENT, type GameState, type Player } from '../engine/types';
import { fromCur, toCur } from '../store';
import type { Screen } from './shared';
import { tr, trMsg } from '../i18n';

const POS: Player['pos'][] = ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'];

/** Edit players, clubs and your career. Any change marks the career as edited. */
export default function Editor({ g, go, update }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const [tab, setTab] = useState<'player' | 'club' | 'career'>('player');
  const [msg, setMsg] = useState('');
  const apply = (fn: (d: GameState) => string | null) => { const e = fn(structuredClone(g)); if (e) { setMsg(e); return; } update((d) => { fn(d); }); setMsg('Saved. This career is now marked as edited.'); };
  return (
    <div className="pg-stack">
      <div className="pg-head" style={{ marginBottom: 0 }}>
        <div><h1 className="pg-title">{tr("Editor")}</h1><p className="pg-sub">{tr("Change any player, club or your own career, to fix data or play your own way. ")}{g.edited ? tr("This career has been edited.") : tr("Saving a change marks the career as edited.")}</p></div>
        <div className="fd-seg" role="tablist" aria-label={tr("What to edit")}>
          {(['player', 'club', 'career'] as const).map((t) => <button key={t} type="button" role="tab" aria-selected={tab === t} className={'fd-seg__opt' + (tab === t ? ' is-on' : '')} onClick={() => { setTab(t); setMsg(''); }}>{t === 'player' ? tr("Player") : t === 'club' ? tr("Club") : tr("Your career")}</button>)}
        </div>
      </div>
      {msg ? <p className={msg.startsWith('Saved') ? 'fd-ok' : 'fd-warn'} role="status">{trMsg(msg)}</p> : null}
      {tab === 'player' ? <PlayerEditor g={g} apply={apply} go={go} /> : tab === 'club' ? <ClubEditor g={g} apply={apply} /> : <CareerEditor g={g} apply={apply} />}
    </div>
  );
}

function Num({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min?: number; max?: number }) {
  return <label className="ed-field"><span className="fd-label">{tr(label)}</span><input className="fd-input" type="number" value={value} min={min} max={max} onChange={(e) => onChange(Number(e.target.value))} /></label>;
}
function Text({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return <label className="ed-field"><span className="fd-label">{tr(label)}</span><input className="fd-input" value={value} onChange={(e) => onChange(e.target.value)} /></label>;
}

function PlayerEditor({ g, apply, go }: { g: GameState; apply: (fn: (d: GameState) => string | null) => void; go: (s: Screen, id?: string) => void }) {
  const [q, setQ] = useState('');
  const [id, setId] = useState<string | null>(null);
  const matches = useMemo(() => (q.trim().length < 2 ? [] : Object.values(g.players).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => b.value - a.value).slice(0, 12)), [g, q]);
  const p = id ? g.players[id] : undefined;
  const [form, setForm] = useState<Record<string, number | string>>({});
  const pick = (x: Player) => { setId(x.id); setQ(''); setForm({ name: x.name, age: x.age, pos: x.pos, potential: x.potential, wage: toCur(x.wage, g.currency), contractEnd: x.contractEnd, clubId: x.clubId, ...Object.fromEntries(Object.entries(x.attributes).map(([k, v]) => [`a:${k}`, v])) }); };
  const set = (k: string, v: number | string) => setForm((f) => ({ ...f, [k]: v }));
  // after saving a range code, show the potential that was rolled
  useEffect(() => { if (p && Number(form.potential) < 0) setForm((f) => ({ ...f, potential: p.potential })); }, [p?.potential]); // eslint-disable-line react-hooks/exhaustive-deps
  const pot = Number(form.potential);
  const clubs = useMemo(() => Object.values(g.clubs).sort((a, b) => a.name.localeCompare(b.name)), [g.clubs]);
  return (
    <section className="pg-card">
      <label className="ed-field" style={{ maxWidth: 360 }}><span className="fd-label">{tr("Find a player")}</span><input className="fd-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tr("Type a name")} aria-label={tr("Find a player to edit")} /></label>
      {matches.length ? <div className="st-results" role="listbox" aria-label={tr("Players")}>{matches.map((m) => <button key={m.id} type="button" role="option" aria-selected={m.id === id} className="st-result" onClick={() => pick(m)}>{m.name} <span className="fd-muted">· {m.pos} · {g.clubs[m.clubId]?.short ?? tr("Free")}</span></button>)}</div> : null}
      {p ? (
        <div className="pg-stack" style={{ marginTop: 12 }}>
          <div className="ed-grid">
            <Text label={tr("Name")} value={String(form.name)} onChange={(v) => set('name', v)} />
            <Num label={tr("Age")} value={Number(form.age)} min={15} max={45} onChange={(v) => set('age', v)} />
            <label className="ed-field"><span className="fd-label">{tr("Position")}</span><select className="fd-input" value={String(form.pos)} onChange={(e) => set('pos', e.target.value)}>{POS.map((x) => <option key={x}>{x}</option>)}</select></label>
            <div className="ed-field">
              <Num label={tr("Potential (1–200 or a range code, hidden in game)")} value={pot} min={-95} max={200} onChange={(v) => set('potential', v)} />
              {pot < 0 ? (isPaCode(pot)
                ? <span className="fd-field__hint">{tr("{0} = a potential from {1} to {2}, rolled when you save", { 0: pot, 1: paRange(pot)[0], 2: paRange(pot)[1] })}</span>
                : <span className="fd-field__hint fd-field__hint--warn">{tr("Range codes are -1 to -10 and -15 to -95 (-85 = 140–170)")}</span>) : null}
            </div>
            <Num label={tr("Wage a week ({0})", { 0: g.currency })} value={Number(form.wage)} min={0} onChange={(v) => set('wage', v)} />
            <Num label={tr("Contract until (season starting)")} value={Number(form.contractEnd)} min={g.year} max={g.year + 6} onChange={(v) => set('contractEnd', v)} />
            <label className="ed-field"><span className="fd-label">{tr("Club")}</span><select className="fd-input" value={String(form.clubId)} onChange={(e) => set('clubId', e.target.value)}><option value={FREE_AGENT}>{tr("Free agent")}</option>{clubs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          </div>
          {(p.pos === 'GK' ? (['Goalkeeping', 'Mental', 'Physical'] as const) : (['Technical', 'Mental', 'Physical'] as const)).map((grp) => (
            <fieldset key={grp} className="ed-attrs"><legend className="fd-label">{tr(grp)}</legend>
              {(ATTRIBUTE_GROUPS[grp] as readonly string[]).map((a) => <Num key={a} label={a} value={Number(form[`a:${a}`] ?? 10)} min={1} max={20} onChange={(v) => set(`a:${a}`, v)} />)}
            </fieldset>
          ))}
          <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
            <FD.Button variant="ghost" onClick={() => go('player', p.id)}>{tr("View player")}</FD.Button>
            <FD.Button onClick={() => apply((d) => editPlayer(d, p.id, { name: String(form.name), age: Number(form.age), pos: form.pos as Player['pos'], potential: Number(form.potential), wage: fromCur(Number(form.wage), g.currency), contractEnd: Number(form.contractEnd), clubId: String(form.clubId), attributes: Object.fromEntries(Object.entries(form).filter(([k]) => k.startsWith('a:')).map(([k, v]) => [k.slice(2), Number(v)])) }))}>{tr("Save player")}</FD.Button>
          </div>
          <p className="hm-note" style={{ margin: 0 }}>{tr("Ability and value are worked out again from the attributes when you save.")}</p>
        </div>
      ) : <p className="hm-note">{tr("Search for anyone in the world: your players, other clubs' or free agents.")}</p>}
    </section>
  );
}

function ClubEditor({ g, apply }: { g: GameState; apply: (fn: (d: GameState) => string | null) => void }) {
  const clubs = useMemo(() => Object.values(g.clubs).sort((a, b) => a.name.localeCompare(b.name)), [g.clubs]);
  const [id, setId] = useState(g.userClubId);
  const c = g.clubs[id];
  const cur = g.currency;
  const [form, setForm] = useState(() => ({ name: c.name, short: c.short, stadium: c.stadium, reputation: c.reputation, balance: toCur(c.balance, cur), transferBudget: toCur(c.transferBudget, cur), wageBudget: toCur(c.wageBudget, cur) }));
  const choose = (x: string) => { const k = g.clubs[x]; setId(x); setForm({ name: k.name, short: k.short, stadium: k.stadium, reputation: k.reputation, balance: toCur(k.balance, cur), transferBudget: toCur(k.transferBudget, cur), wageBudget: toCur(k.wageBudget, cur) }); };
  const set = (k: keyof typeof form, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <section className="pg-card pg-stack">
      <label className="ed-field" style={{ maxWidth: 360 }}><span className="fd-label">{tr("Club")}</span><select className="fd-input" value={id} onChange={(e) => choose(e.target.value)}>{clubs.map((k) => <option key={k.id} value={k.id}>{k.name}{k.id === g.userClubId ? tr(" (yours)") : ''}</option>)}</select></label>
      <div className="ed-grid">
        <Text label={tr("Name")} value={form.name} onChange={(v) => set('name', v)} />
        <Text label={tr("Short name (up to 4)")} value={form.short} onChange={(v) => set('short', v)} />
        <Text label={tr("Stadium")} value={form.stadium} onChange={(v) => set('stadium', v)} />
        <Num label={tr("Reputation (1–99)")} value={form.reputation} min={1} max={99} onChange={(v) => set('reputation', v)} />
        <Num label={`Balance (${cur})`} value={form.balance} onChange={(v) => set('balance', v)} />
        <Num label={tr("Transfer budget ({0})", { 0: cur })} value={form.transferBudget} min={0} onChange={(v) => set('transferBudget', v)} />
        <Num label={tr("Wage budget a week ({0})", { 0: cur })} value={form.wageBudget} min={0} onChange={(v) => set('wageBudget', v)} />
      </div>
      <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
        <FD.Button onClick={() => apply((d) => editClub(d, id, { name: form.name, short: form.short, stadium: form.stadium, reputation: form.reputation, balance: fromCur(form.balance, cur), transferBudget: fromCur(form.transferBudget, cur), wageBudget: fromCur(form.wageBudget, cur) }))}>{tr("Save club")}</FD.Button>
      </div>
    </section>
  );
}

function CareerEditor({ g, apply }: { g: GameState; apply: (fn: (d: GameState) => string | null) => void }) {
  const pr = g.managerProfile ?? profileOf(structuredClone(g));
  const [name, setName] = useState(g.managerName);
  const [badge, setBadge] = useState<Badge>(pr.badge);
  const [attrs, setAttrs] = useState<Record<string, number>>(() => Object.fromEntries(Object.entries(pr.attrs).map(([k, v]) => [k, Math.floor(v)])));
  const [trust, setTrust] = useState(Math.round(g.career?.trust ?? 60));
  return (
    <section className="pg-card pg-stack">
      <div className="ed-grid">
        <Text label={tr("Your name")} value={name} onChange={setName} />
        <label className="ed-field"><span className="fd-label">{tr("Coaching licence")}</span><select className="fd-input" value={badge} onChange={(e) => setBadge(e.target.value as Badge)}><option value="None">{tr("None")}</option>{BADGES.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <Num label={tr("Board confidence (0–100)")} value={trust} min={0} max={100} onChange={setTrust} />
      </div>
      <fieldset className="ed-attrs"><legend className="fd-label">{tr("Your attributes")}</legend>
        {MGR_ATTRS.map((a) => <Num key={a.id} label={tr(a.label)} value={attrs[a.id] ?? 10} min={1} max={20} onChange={(v) => setAttrs((x) => ({ ...x, [a.id]: v }))} />)}
      </fieldset>
      <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
        <FD.Button onClick={() => apply((d) => editCareer(d, { managerName: name, badge, attrs, trust }))}>{tr("Save career")}</FD.Button>
      </div>
    </section>
  );
}
