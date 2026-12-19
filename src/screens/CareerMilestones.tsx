import type { GameState, Player } from '../engine/types';
import { CAREER_METRICS, CAREER_METRIC_LABELS, CAREER_MILESTONE_TARGETS, recordedCareerTotals } from '../engine/career-milestones';
import { tr } from '../i18n';

export default function CareerMilestones({g,p,retired=false}: {g:GameState; p:Pick<Player,'pos'|'independentCareer'|'independentStats'|'careerMilestones'>; retired?:boolean}) {
  if (!g.experimentalIndependentRollover) return null;
  const totals = recordedCareerTotals(p);
  const metrics = CAREER_METRICS.filter(m => m === 'cleanSheets' ? p.pos === 'GK' || totals[m] > 0
    : m === 'goals' || m === 'assists' ? p.pos !== 'GK' || totals[m] > 0 : true);
  return <section className="pg-card">
    <h2 className="pg-h">{tr('Career milestones')}</h2>
    <p className="hm-note">{tr('Includes recorded competitive club matches across all seasons in this career, excluding history before the career began.')}</p>
    {metrics.map(metric => {
      const next = CAREER_MILESTONE_TARGETS[metric].find(target => target > totals[metric]);
      return <div key={metric} style={{display:'flex',justifyContent:'space-between',gap:12,alignItems:'baseline',padding:'5px 0'}}>
        <span>{tr(CAREER_METRIC_LABELS[metric])}</span>
        <strong>{totals[metric]} {!retired && <span className="fd-muted" style={{fontWeight:'normal'}}>{next ? tr(' / {0} next', {0:next}) : tr(' · All targets reached')}</span>}</strong>
      </div>;
    })}
    {!!p.careerMilestones?.length && <>
      <h3 className="pg-h" style={{marginTop:12}}>{tr('Recorded achievements')}</h3>
      <div className="pg-stack" style={{gap:4}}>
        {p.careerMilestones.map(m => <div key={m.metric+'-'+m.target} style={{display:'flex',justifyContent:'space-between',gap:12,flexWrap:'wrap'}}>
          <strong>{tr(CAREER_METRIC_LABELS[m.metric])}: {m.target}</strong>
          <span className="fd-muted">{m.date} · {g.clubs[m.clubId]?.name ?? m.clubId}</span>
        </div>)}
      </div>
    </>}
  </section>;
}
