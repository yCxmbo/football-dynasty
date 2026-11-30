/* The captaincy group on Squad → Dynamics: captain and two vice-captains, with their leadership and morale. */
import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { squadOf } from '../engine/index';
import { captainOf, setCaptain, setViceCaptains, STRONG_LEADER, strongLeaders, vicesOf } from '../engine/leadership';
import type { GameState, Player } from '../engine/types';
import { tr, trMsg } from '../i18n';

const lead = (p?: Player) => p?.attributes.Leadership ?? 10;

export function LeadersCard({ g, update }: { g: GameState; update: (fn: (d: GameState) => void) => void }) {
  const [note, setNote] = useState('');
  const ft = squadOf(g, g.userClubId).filter((p) => p.squad === 'First team' && !p.loan).sort((a, b) => lead(b) - lead(a) || b.age - a.age);
  const cap = captainOf(g, g.userClubId);
  const vices = vicesOf(g);
  const label = (p: Player) => `${pName(p)} · ${tr('leadership {0}', { 0: lead(p) })}${p.morale === 'low' ? ` · ${tr('unhappy')}` : ''}`;
  const pickCaptain = (id: string) => { let m = ''; update((d) => { m = setCaptain(d, id); setViceCaptains(d, vicesOf(d).filter((x) => x !== id)); }); setTimeout(() => setNote(trMsg(m)), 0); };
  const pickVice = (i: number, id: string) => {
    const next = [...vices]; next[i] = id;
    let m = ''; update((d) => { m = setViceCaptains(d, next.filter(Boolean)); }); setTimeout(() => setNote(trMsg(m)), 0);
  };
  const strong = strongLeaders(g);
  return (
    <section className="pg-card ldr" aria-labelledby="ldr-h">
      <h2 className="pg-h" id="ldr-h">{tr('Leaders')}</h2>
      <p className="hm-note" style={{ marginTop: 0 }}>{tr('Your captain and two vice-captains. Strong leaders (leadership {0}+) keep unrest from spreading and rally the squad in a bad run; when the captain is not playing, the first vice-captain on the pitch wears the armband.', { 0: STRONG_LEADER })}</p>
      <div className="ldr__grid">
        <label className="hs-add__field"><span className="fd-label">{tr('Captain')}</span>
          <select className="fd-input" value={cap?.id ?? ''} onChange={(e) => pickCaptain(e.target.value)}>{ft.map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}</select></label>
        {[0, 1].map((i) => (
          <label key={i} className="hs-add__field"><span className="fd-label">{tr('Vice-captain {0}', { 0: i + 1 })}</span>
            <select className="fd-input" value={vices[i] ?? ''} onChange={(e) => pickVice(i, e.target.value)}>
              <option value="">{tr('None')}</option>
              {ft.filter((p) => p.id !== cap?.id && !vices.filter((_, j) => j !== i).includes(p.id)).map((p) => <option key={p.id} value={p.id}>{label(p)}</option>)}
            </select></label>
        ))}
      </div>
      <p className="hm-note" style={{ margin: '8px 0 0' }}>{tr('Strong leaders in the group: {0} of 3.', { 0: strong })}</p>
      {note ? <p className="hm-note" role="status" style={{ margin: '4px 0 0' }}>{note}</p> : null}
    </section>
  );
}
