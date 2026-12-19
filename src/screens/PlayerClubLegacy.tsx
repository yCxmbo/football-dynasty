import type { GameState, IndependentPlayerSeasonStats } from '../engine/types';
import { clubLegacyStats } from '../engine/club-legacy';
import { clubLegacyTierLabel } from './ClubHallOfFame';
import { tr } from '../i18n';

export default function PlayerClubLegacy({g,rows}: {g:GameState; rows:IndependentPlayerSeasonStats[]}) {
  if (!g.experimentalIndependentRollover) return null;
  const clubs = [...new Set(rows.map(r=>r.clubId))].flatMap(id=>{
    const stats=clubLegacyStats(rows,id);
    return stats ? [{id,...stats}] : [];
  }).sort((a,b)=>b.score-a.score || b.apps-a.apps || a.id.localeCompare(b.id));
  if (!clubs.length) return null;
  return <section className="pg-card">
    <h2 className="pg-h">{tr('Club legacy rating')}</h2>
    {clubs.map(c=><div key={c.id} style={{padding:'6px 0'}}>
      <div style={{display:'flex',justifyContent:'space-between',gap:10}}>
        <strong>{g.clubs[c.id]?.name ?? rows.find(r=>r.clubId===c.id)?.club ?? c.id}</strong>
        <strong>{c.score}/100</strong>
      </div>
      <span className="fd-muted">{tr(clubLegacyTierLabel(c.tier))} · {tr('{0} apps',{0:c.apps})} · {c.firstYear}–{c.lastYear}</span>
      <progress value={c.score} max={100} aria-label={tr('Club legacy rating')} style={{width:'100%',height:5,accentColor:'var(--fd-accent, #13a89e)'}} />
    </div>)}
  </section>;
}
