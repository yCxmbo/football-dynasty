import SetPieceLibrary from './SetPieceLibrary';
import RestartLayoutDesigner from './RestartLayoutDesigner';
import { restartAttackFactor, restartDefenceFactor } from '../engine/restart-layout';
import SetPieceAnalytics from './SetPieceAnalytics';
import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { squadOf } from '../engine/game';
import { captainOf, setCaptain, setTaker, takersOf } from '../engine/leadership';
import type { GameState, Player } from '../engine/types';
import { BODIES, CORNERS, DEFAULT_ROUTINES, defensiveCornerFactor, estimateCorners, FREE_KICKS, ROUTINE_KINDS, routineKnowledge, hasCornerVariants, SPECIALIST_DUTIES, specialistQuality, specialistDefenceFactor, type SpecialistDuty, type TakerPriorityKind, type Routines as R } from '../engine/routines';
import { tr } from '../i18n';

type Kind = 'pen' | 'fk' | 'corner';
const KINDS: Array<{ k: Kind; label: string; attr: string }> = [
  { k: 'pen', label: tr("Penalties"), attr: 'Penalties' },
  { k: 'fk', label: tr("Free kicks"), attr: 'Free Kicks' },
  { k: 'corner', label: tr("Corners"), attr: 'Corners' },
];

/** Captain and set-piece takers for your side. */
export default function SetPieces({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [note, setNote] = useState('');
  const ft = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team' && p.pos !== 'GK');
  const all = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team');
  const cap = captainOf(g, g.userClubId);
  const takers = takersOf(g);
  const a = (p: Player, k: string) => p.attributes[k] ?? 10;
  const by = (k: string, list: Player[]) => list.slice().sort((x, y) => a(y, k) - a(x, k));
  const best = (k: string) => by(k, ft)[0];
  return (
    <section className="pg-card">
      <h2 className="pg-h">{tr("Captain and set pieces")}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr("A captain with high Leadership lifts the side, more so when it's behind. Naming a weak or very young captain, or taking the armband from a respected leader, upsets the dressing room. Takers' attributes decide how often set pieces go in; if a taker isn't playing, the best available steps up.")}</p>
      <div className="sp-grid">
        <label className="sp-field"><span className="pg-h" style={{ margin: 0 }}>{tr("Captain")}</span>
          <select className="fd-input" value={cap?.captain ? cap.id : ''} aria-label={tr("Captain")} onChange={(e) => {
            const id = e.target.value; if (!id) return;
            let msg = '';
            update((d) => { msg = setCaptain(d, id); });
            setTimeout(() => setNote(msg), 0);
          }}>
            {!cap?.captain ? <option value="">{tr('Not chosen (best leader: {0})', { 0: cap?.name })}</option> : null}
            {by('Leadership', all).map((p) => <option key={p.id} value={p.id}>{pName(p)}{tr(" · Leadership ")}{a(p, 'Leadership')}{p.age < 22 ? ` · ${p.age}` : ''}</option>)}
          </select>
        </label>
        {KINDS.map(({ k, label, attr }) => (
          <label key={k} className="sp-field"><span className="pg-h" style={{ margin: 0 }}>{tr(label)}</span>
            <select className="fd-input" value={takers[k] ?? ''} aria-label={`${label} taker`} onChange={(e) => update((d) => setTaker(d, k, e.target.value || undefined))}>
              <option value="">{tr('Best available ({0} · {1})', { 0: best(attr)?.name, 1: best(attr) ? a(best(attr), attr) : '–' })}</option>
              {by(attr, ft).map((p) => <option key={p.id} value={p.id}>{pName(p)} · {tr(attr)} {a(p, attr)}</option>)}
            </select>
          </label>
        ))}
      </div>
      {note ? <p className="fd-warn" role="status" style={{ marginBottom: 0 }}>{note}</p> : null}
      <SetPieceLibrary key={g.userClubId} g={g} update={update}/>
      <TakerPriorities g={g} update={update} players={ft} />
      <Routines g={g} update={update} />
      <RestartLayoutDesigner g={g} update={update}/>
      <SpecialistAssignments g={g} update={update} players={ft} />
      <SetPieceAnalytics g={g} />
    </section>
  );
}

/** Corner and free-kick routines, with an estimate from your current eleven. */
function Routines({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const r = g.routines ?? DEFAULT_ROUTINES;
  const xi = g.lineup.map((id) => g.players[id]).filter((p) => p && p.pos !== 'GK');
  const taker = (takersOf(g).corner && g.players[takersOf(g).corner!]) || xi.slice().sort((a, b) => (b.attributes.Corners ?? 10) - (a.attributes.Corners ?? 10))[0];
  const set = (c: Partial<R>) => update((d) => { d.routines = { ...(d.routines ?? DEFAULT_ROUTINES), ...c }; });
  const est = (c: R['corner']) => estimateCorners({ ...r, corner: c }, taker?.attributes.Corners ?? 10, xi.map((p) => p.attributes))*restartAttackFactor({...r,corner:c},'corner',xi.filter(p=>p.id!==taker?.id).map(p=>({id:p.id,attrs:p.attributes})));
  const seg = <T extends string>(label: string, value: T, opts: Array<{ id: T; label: string; desc: string }>, onPick: (v: T) => void, extra?: (id: T) => string) => (
    <div className="fd-field">
      <span className="fd-field__label">{tr(label)}</span>
      <div className="fd-seg" role="radiogroup" aria-label={tr(label)} style={{ flexWrap: 'wrap' }}>
        {opts.map((o) => <button key={o.id} type="button" role="radio" aria-checked={value === o.id} title={tr(o.desc)} className={'fd-seg__opt' + (value === o.id ? ' is-on' : '')} onClick={() => onPick(o.id)}>{tr(o.label)}{extra ? <span className="fd-muted sp-est"> {extra(o.id)}</span> : null}</button>)}
      </div>
      <span className="fd-field__hint">{tr(opts.find((o) => o.id === value)!.desc)}</span>
    </div>
  );
  return (
    <div className="sp-routines">
      <h3 className="pg-h" style={{ marginTop: 16 }}>{tr("Set-piece routines")}</h3>
      <p className="hm-note">Routine familiarity grows through set-piece training and competitive match usage. Changing a routine restores its own learned score or the neutral starting value of 50%.</p>
      <div className="training-readiness__grid">{ROUTINE_KINDS.map(k=><div key={k}><span className="fd-label">{{corner:'Attacking corners',fk:'Attacking free kicks',throwIn:'Attacking throw-ins',cornerDefence:'Defending corners',fkDefence:'Defending free kicks',throwDefence:'Defending throw-ins'}[k]}</span><strong>{Math.round(routineKnowledge(r,k,g.userClubId))}%</strong><progress max={100} value={routineKnowledge(r,k,g.userClubId)} aria-label={k+' familiarity'}/></div>)}</div>
      {(hasCornerVariants(r,'attack')||hasCornerVariants(r,'defence'))&&<p className="hm-note">{tr("Estimates and familiarity here show the general corner setup. Flank-specific previews are in the pitch designer.")}</p>}
      <p className="hm-note" style={{ marginTop: 0 }}>{tr("Expected goals from ten corners with your current eleven")}{taker ? tr(" and {0} taking them", { 0: taker.name }) : ''}{tr(" are shown beside each corner routine.")}</p>
      {seg('Corners', r.corner, CORNERS, (v) => set({ corner: v }), (id) => est(id).toFixed(2))}
      <div className="sp-grid">
        <label className="sp-field"><span className="fd-label">Corner delivery</span>
          <select className="fd-input" value={r.cornerDelivery ?? 'mixed'} onChange={e=>set({cornerDelivery:e.target.value as NonNullable<R['cornerDelivery']>})}>
            <option value="mixed">Mixed delivery</option><option value="inswing">Inswinging</option><option value="outswing">Outswinging</option>
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Preferred corner receiver</span>
          <select className="fd-input" value={r.cornerTarget??''} onChange={e=>set({cornerTarget:e.target.value||undefined})}>
            <option value="">Automatic selection</option>
            {squadOf(g,g.userClubId).filter(p=>p.squad==='First team'&&p.pos!=='GK').map(p=><option key={p.id} value={p.id}>{pName(p)} · Heading {p.attributes.Heading??10} · Jumping {p.attributes['Jumping Reach']??10}</option>)}
          </select>
        </label>
      </div>
      <p className="hm-note">Inswinging deliveries favour near-post and central routines; outswinging deliveries favour far-post and second-ball opportunities. A preferred receiver is more likely to be selected if available and not taking the corner.</p>
      {seg('Free kicks', r.fk, FREE_KICKS, (v) => set({ fk: v }))}
      <div className="sp-grid">
        <label className="sp-field"><span className="fd-label">Preferred free-kick receiver</span>
          <select className="fd-input" value={r.fkTarget??''} onChange={e=>set({fkTarget:e.target.value||undefined})}>
            <option value="">Automatic selection</option>
            {squadOf(g,g.userClubId).filter(p=>p.squad==='First team'&&p.pos!=='GK').map(p=><option key={p.id} value={p.id}>{pName(p)} · Heading {p.attributes.Heading??10} · Long Shots {p.attributes['Long Shots']??10}</option>)}
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Defensive free-kick emphasis</span>
          <select className="fd-input" value={r.fkDefence??'mixed'} onChange={e=>set({fkDefence:e.target.value as NonNullable<R['fkDefence']>})}>
            <option value="mixed">Default</option><option value="wall">Protect against direct shots</option><option value="aerial">Defend aerial deliveries</option><option value="short-cover">Cover short passes</option>
          </select>
        </label>
      </div>
      <p className="hm-note">Preferred receivers apply to delivered or short free kicks, not direct shots. Defensive emphasis reduces conversion against the chosen restart type but exposes other routines slightly.</p>
      {seg('Players forward', r.bodies, BODIES, (v) => set({ bodies: v }))}
      <h3 className="pg-h" style={{marginTop:16}}>Throw-in strategies</h3>
      <p className="hm-note">Configure attacking throw-ins. Mixed keeps the previous match simulation unchanged; short routines favour retention, long throws aerial chances, and quick throws movement.</p>
      <div className="sp-grid">
        <label className="sp-field"><span className="fd-label">Attacking throw-ins</span>
          <select className="fd-input" value={r.throwIn??'mixed'} onChange={e=>set({throwIn:e.target.value as NonNullable<R['throwIn']>})}>
            <option value="mixed">Default</option><option value="short">Short possession</option><option value="long">Long attacking throws</option><option value="quick">Quick restarts</option>
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Throw-in taker</span>
          <select className="fd-input" value={r.throwTaker??''} onChange={e=>set({throwTaker:e.target.value||undefined})}>
            <option value="">Automatic selection</option>
            {squadOf(g,g.userClubId).filter(p=>p.squad==='First team'&&p.pos!=='GK').map(p=><option key={p.id} value={p.id}>{pName(p)} · Strength {p.attributes.Strength??10} · Passing {p.attributes.Passing??10}</option>)}
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Preferred throw-in receiver</span>
          <select className="fd-input" value={r.throwTarget??''} onChange={e=>set({throwTarget:e.target.value||undefined})}>
            <option value="">Automatic selection</option>
            {squadOf(g,g.userClubId).filter(p=>p.squad==='First team'&&p.pos!=='GK').map(p=><option key={p.id} value={p.id}>{pName(p)}</option>)}
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Defending throw-ins</span>
          <select className="fd-input" value={r.throwDefence??'mixed'} onChange={e=>set({throwDefence:e.target.value as NonNullable<R['throwDefence']>})}>
            <option value="mixed">Default</option><option value="press">Press short receivers</option><option value="aerial">Defend long throws</option><option value="compact">Cover quick runners</option>
          </select>
        </label>
      </div>
      <h3 className="pg-h" style={{marginTop:16}}>Defending corners</h3>
      <p className="hm-note">Choose a marking system, protect the posts and optionally keep an outlet forward. The outlet reduces defensive coverage but can create a counterattack.</p>
      <div className="sp-grid">
        <label className="sp-field"><span className="fd-label">Marking system</span>
          <select className="fd-input" value={r.cornerMarking??'mixed'} onChange={e=>set({cornerMarking:e.target.value as NonNullable<R['cornerMarking']>})}>
            <option value="mixed">Default</option><option value="zonal">Zonal marking</option><option value="man">Man-marking</option><option value="hybrid">Hybrid marking</option>
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Post protection</span>
          <select className="fd-input" value={r.cornerPosts??'none'} onChange={e=>set({cornerPosts:e.target.value as NonNullable<R['cornerPosts']>})}>
            <option value="none">No dedicated post guards</option><option value="near">Near post</option><option value="far">Far post</option><option value="both">Both posts</option>
          </select>
        </label>
        <label className="sp-field"><span className="fd-label">Counterattack outlet</span>
          <select className="fd-input" value={r.cornerOutlet??''} onChange={e=>set({cornerOutlet:e.target.value||undefined})}>
            <option value="">Everyone defends</option>
            {squadOf(g,g.userClubId).filter(p=>p.squad==='First team'&&p.pos!=='GK').map(p=><option key={p.id} value={p.id}>{pName(p)} · Pace {p.attributes.Pace??10} · Acceleration {p.attributes.Acceleration??10}</option>)}
          </select>
        </label>
      </div>
      <p className="hm-note">Estimated opposition corner conversion modifier with your selected XI (before finishing and goalkeeper effects):</p>
      <div style={{overflowX:'auto'}}><table className="fd-mini"><thead><tr><th>Opposition routine</th><th>Conversion modifier</th></tr></thead><tbody>
        {CORNERS.map(o=>{const factor=defensiveCornerFactor(r,{...DEFAULT_ROUTINES,corner:o.id},xi.filter(p=>p.id!==r.cornerOutlet).map(p=>p.attributes),xi.some(p=>p.id===r.cornerOutlet))*specialistDefenceFactor(r,{...DEFAULT_ROUTINES,corner:o.id},xi.filter(p=>p.id!==r.cornerOutlet).map(p=>({id:p.id,attrs:p.attributes})))*restartDefenceFactor(r,'cornerDefence',{...DEFAULT_ROUTINES,corner:o.id},xi.filter(p=>p.id!==r.cornerOutlet).map(p=>({id:p.id,attrs:p.attributes})));return <tr key={o.id}><td>{tr(o.label)}</td><td className={factor<1?'pred-up':factor>1?'pred-down':'fd-muted'}>{factor>1?'+':''}{((factor-1)*100).toFixed(1)}%</td></tr>;})}
      </tbody></table></div>
    </div>
  );
}

function TakerPriorities({g,update,players}:{g:GameState;update:(fn:(d:GameState)=>void)=>void;players:Player[]}) {
  const [open,setOpen]=useState(false);
  const groups:Array<{kind:TakerPriorityKind;label:string;attr:string;limit:number}>=[
    {kind:'pen',label:'Penalty and shootout order',attr:'Penalties',limit:5},
    {kind:'fk',label:'Free-kick priorities',attr:'Free Kicks',limit:3},
    {kind:'corner',label:'General corner priorities',attr:'Corners',limit:3},
    {kind:'cornerLeft',label:'Left corner priorities',attr:'Corners',limit:3},
    {kind:'cornerRight',label:'Right corner priorities',attr:'Corners',limit:3},
  ];
  const save=(kind:TakerPriorityKind,ids:string[])=>update(d=>{
    const routines=d.routines??={...DEFAULT_ROUTINES};
    const valid=[...new Set(ids)].filter(id=>d.players[id]?.clubId===d.userClubId&&d.players[id].squad==='First team'&&d.players[id].pos!=='GK');
    (routines.takerPriorities??={})[kind]=valid;
  });
  return <div className="sp-routines">
    <div className="pg-row"><h3 className="pg-h">Set-piece taker priorities</h3><button type="button" className="pg-link" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide priorities':'Manage priorities'}</button></div>
    {open?<><p className="hm-note">Ranked choices override the single taker above. Unavailable choices are skipped; side-specific corner lists take precedence over the general list. Remaining shootout players are ordered by penalty ability.</p>
    {groups.map(({kind,label,attr,limit})=>{
      const list=(g.routines?.takerPriorities?.[kind]??[]).filter(id=>players.some(p=>p.id===id));
      const sorted=players.slice().sort((a,b)=>((b.attributes[attr]??10)+(kind==='pen'?(b.attributes.Composure??10)/2:0))-((a.attributes[attr]??10)+(kind==='pen'?(a.attributes.Composure??10)/2:0)));
      return <div key={kind} className="fd-field" style={{marginBottom:12}}>
        <strong>{label}</strong>
        {list.map((id,i)=><div key={id} className="pg-row" style={{gap:8,flexWrap:'wrap'}}><span>{i+1}. {g.players[id]?.name}</span>
          <button type="button" className="pg-link" disabled={i===0} aria-label={'Move '+g.players[id]?.name+' up'} onClick={()=>{const next=[...list];[next[i-1],next[i]]=[next[i],next[i-1]];save(kind,next);}}>↑</button>
          <button type="button" className="pg-link" disabled={i===list.length-1} aria-label={'Move '+g.players[id]?.name+' down'} onClick={()=>{const next=[...list];[next[i],next[i+1]]=[next[i+1],next[i]];save(kind,next);}}>↓</button>
          <button type="button" className="pg-link" onClick={()=>save(kind,list.filter(x=>x!==id))}>Remove</button>
        </div>)}
        {list.length<limit?<select className="fd-input" aria-label={label+' add player'} value="" onChange={e=>{if(e.target.value)save(kind,[...list,e.target.value]);}}>
          <option value="">Add specialist…</option>{sorted.filter(p=>!list.includes(p.id)).map(p=><option key={p.id} value={p.id}>{pName(p)} · {attr} {p.attributes[attr]??10}{kind==='pen'?' · Composure '+(p.attributes.Composure??10):''}</option>)}
        </select>:null}
        <button type="button" className="pg-link" onClick={()=>save(kind,sorted.slice(0,limit).map(p=>p.id))}>Recommend order</button>
        {list.length?<button type="button" className="pg-link" onClick={()=>save(kind,[])}>Clear order</button>:null}
      </div>;
    })}</>:null}
  </div>;
}

function SpecialistAssignments({g,update,players}:{g:GameState;update:(fn:(d:GameState)=>void)=>void;players:Player[]}) {
  const [open,setOpen]=useState(false);
  const assignments=g.routines?.specialists??{};
  const save=(duty:SpecialistDuty,id:string)=>update(d=>{
    const r=d.routines??={...DEFAULT_ROUTINES};
    const assignments=r.specialists??={};
    if(!id){delete assignments[duty];return;}
    if(d.players[id]?.clubId!==d.userClubId||d.players[id].squad!=='First team'||d.players[id].pos==='GK')return;
    const phase=SPECIALIST_DUTIES.find(x=>x.id===duty)?.phase;
    for(const x of SPECIALIST_DUTIES)if(x.phase===phase&&assignments[x.id]===id)delete assignments[x.id];
    assignments[duty]=id;
  });
  return <div className="sp-routines">
    <div className="pg-row"><h3 className="pg-h">Set-piece specialists</h3><button className="pg-link" type="button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Hide assignments':'Manage assignments'}</button></div>
    {open?<><p className="hm-note">Assign one duty per player in each phase. Players may have separate attacking and defensive duties. Assignments only apply while players are on the pitch and eligible for the task. Post guards require matching post protection.</p>
    {(['attack','defence'] as const).map(phase=><div key={phase}><h4>{phase==='attack'?'Attacking specialists':'Defensive specialists'}</h4><div className="sp-grid">
      {SPECIALIST_DUTIES.filter(d=>d.phase===phase).map(d=>{
        const list=players.slice().sort((a,b)=>specialistQuality(d.id,b.attributes)-specialistQuality(d.id,a.attributes));
        const chosen=list.find(p=>p.id===assignments[d.id]);
        return <label key={d.id} className="sp-field"><span className="fd-label">{d.label}</span><select className="fd-input" value={chosen?.id??''} onChange={e=>save(d.id,e.target.value)}>
          <option value="">Unassigned</option>{list.map(p=><option key={p.id} value={p.id}>{pName(p)} · {specialistQuality(d.id,p.attributes).toFixed(1)}/20{g.lineup.includes(p.id)?'':' · Not in XI'}</option>)}
        </select><span className="hm-note">{d.keys.join(' · ')}{chosen?' · '+(g.lineup.includes(chosen.id)?'In XI':'Not in XI'):''}</span></label>;
      })}
    </div></div>)}
    <p className="hm-note">Assigning a player to another duty in the same phase moves him to that duty. A player staying back is less likely to receive an attacking delivery. The counterattack outlet cannot act as a defensive marker or post guard while forward.</p>
    </>:null}
  </div>;
}
