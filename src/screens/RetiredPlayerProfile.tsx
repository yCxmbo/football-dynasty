import { FD } from '../ds';
import { canHostTestimonial, planTestimonial, scheduleTestimonial } from '../engine/testimonials';
import type { GameState, RetiredPlayerArchive } from '../engine/types';
import type { Screen } from './shared';
import { ROLES } from '../engine/staff';
import { nationName } from '../engine/nations';
import CareerMilestones from './CareerMilestones';
import PlayerClubLegacy from './PlayerClubLegacy';
import { tr } from '../i18n';

export default function RetiredPlayerProfile({g,p,go,update}:{g:GameState;p:RetiredPlayerArchive;go:(s:Screen,id?:string)=>void;update:(fn:(d:GameState)=>void)=>void}) {
  const club = g.clubs[p.clubId];
  const path = p.postCareer;
  const testimonial=p.testimonial;
  const eligible=canHostTestimonial(g,p);
  const plan=eligible ? planTestimonial(g,p) : undefined;
  const mgr = path?.kind==='manager' ? g.managers?.all[path.managerId] : undefined;
  const staffRole = path?.kind === 'staff' ? ROLES.find(r=>r.role===path.role)?.title : undefined;
  const rows = [...p.independentCareer].sort((a,b)=>b.year-a.year || a.club.localeCompare(b.club) || a.clubId.localeCompare(b.clubId));
  return <div className="pg-stack player-page" style={{gap:16}}>
    <div className="pg-head">
      <div><h1 className="pg-title">{p.name}</h1><p className="pg-sub">{tr('Retired')} · {p.position} · {nationName(p.nationality)} · {tr('Retired aged {0}',{0:p.age})} · {p.retiredOn}</p>
      {club && <button type="button" className="pg-link" onClick={()=>go('club',club.id)}>{tr('Last club')}: {club.name}</button>}</div>
      <button type="button" className="pg-link" onClick={()=>go('history')}>{tr('Club history')}</button>
    </div>
    <CareerMilestones g={g} p={{pos:p.position,independentCareer:p.independentCareer,careerMilestones:p.careerMilestones}} retired />
    <PlayerClubLegacy g={g} rows={rows} />
    {(eligible || testimonial) && <section className="pg-card">
      <h2 className="pg-h">{tr('Testimonial match')}</h2>
      {testimonial && <p className="hm-note">
        {g.clubs[testimonial.hostClubId]?.name} — {g.clubs[testimonial.opponentId]?.name} · {testimonial.date} · {tr(testimonial.status==='played'?'Played':testimonial.status==='scheduled'?'Scheduled':'Postponed')}
        {testimonial.score ? ' · '+testimonial.score.join('–') : ''}
      </p>}
      {eligible && (!testimonial || testimonial.status==='cancelled') && <>
        <p className="hm-note">{tr('A friendly in honour of the retired player, played by the clubs’ active squads.')}</p>
        {plan ? <><p>{tr('Available date: {0} against {1}.',{0:plan.date,1:g.clubs[plan.opponentId]?.name})}</p>
          <FD.Button size="sm" onClick={()=>update(d=>{scheduleTestimonial(d,p.playerId)})}>{tr('Arrange testimonial')}</FD.Button></>
          : <p className="hm-note">{tr('No safe testimonial date is currently available. Try again later.')}</p>}
      </>}
    </section>}
    {(p.postCareer || !!p.tributeClubIds?.length) && <section className="pg-card">
      <h2 className="pg-h">{tr('Life after football')}</h2>
      {!!p.tributeClubIds?.length && <div><strong>{tr('Club tributes')}</strong><p className="hm-note">{p.tributeClubIds.map(id=>g.clubs[id]?.name ?? id).join(' · ')}</p></div>}
      {p.postCareer?.kind==='manager' && <div>
        <strong>{tr('Entered management')}</strong>
        <p className="hm-note">{mgr?.clubId
          ? g.clubs[mgr.clubId]?.name ?? mgr.clubId
          : mgr ? tr('Available for manager jobs') : tr('Former manager')}</p>
      </div>}
      {p.postCareer?.kind==='staff' && <div>
        <strong>{tr(staffRole ?? 'Former player')}</strong>
        <p className="hm-note">{tr('Eligible to return to {0} as staff from {1}.',{0:g.clubs[p.postCareer.clubId]?.name ?? p.postCareer.clubId,1:p.postCareer.availableOn})}</p>
      </div>}
    </section>}
    <section className="pg-card">
      <h2 className="pg-h">{tr('Recorded career history')}</h2>
      {rows.length ? <div style={{overflowX:'auto'}}><table className="fd-mini">
        <thead><tr><th>{tr('Season')}</th><th>{tr('Club')}</th><th className="fd-num">{tr('Apps')}</th><th className="fd-num">{tr('Goals')}</th><th className="fd-num">{tr('Assists')}</th><th className="fd-num">{tr('Rating')}</th></tr></thead>
        <tbody>{rows.map((r,i)=><tr key={r.country+'-'+r.year+'-'+r.clubId+'-'+i}><td>{r.year}</td><td>{g.clubs[r.clubId] ? <button type="button" className="pg-link" onClick={()=>go('club',r.clubId)}>{r.club}</button> : r.club}</td><td className="fd-num">{r.apps}</td><td className="fd-num">{r.goals}</td><td className="fd-num">{r.assists}</td><td className="fd-num">{r.apps ? (r.ratingSum/r.apps).toFixed(2) : '—'}</td></tr>)}</tbody>
      </table></div> : <p className="hm-note">{tr('No independent competitive statistics were recorded for this player.')}</p>}
    </section>
    {!!p.awards?.length && <section className="pg-card"><h2 className="pg-h">{tr('Awards')}</h2>{p.awards.map((a,i)=><div key={i}>{a}</div>)}</section>}
  </div>;
}
