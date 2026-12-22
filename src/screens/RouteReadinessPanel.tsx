import { hasAdvancedRoutes, routeOutlets, routeReadiness } from '../engine/build-up';
import type { GameState } from '../engine/types';
import { tr } from '../i18n';

export default function RouteReadinessPanel({g}:{g:GameState}){
  const i=g.instructions;
  if(!hasAdvancedRoutes(i))return null;
  const xi=g.lineup.map(id=>{const p=g.players[id];return p?{attrs:p.attributes,condition:p.condition}:undefined;});
  const r=routeReadiness(i,routeOutlets(g,'attack',xi),routeOutlets(g,'defence',xi));
  const rows:{label:string;n:number;ok:boolean}[]=[];
  if(i?.buildUpRoute&&i.buildUpRoute!=='mixed')rows.push({label:tr("Build-up outlets"),n:r.build.length,ok:r.build.length>=(i.buildUpRoute==='direct'?1:2)});
  if(i?.distributionTarget&&i.distributionTarget!=='mixed')rows.push({label:tr("Distribution targets"),n:r.distribution.length,ok:!!r.keeper&&r.distribution.length>0});
  if(i?.counterRoute&&i.counterRoute!=='mixed')rows.push({label:tr("Counterattack runners"),n:r.counter.length,ok:i.onWin==='counter'&&r.counter.length>0});
  if(i?.blockStructure&&i.blockStructure!=='balanced')rows.push({label:tr("Block cover players"),n:r.cover.length,ok:r.cover.length>=(i.blockStructure==='compact'?3:2)&&(i.blockStructure!=='layered'||r.deeper>=2)});
  const conflict=(i?.distributionTarget==='forward'&&i.distribution==='short')||(i?.distributionTarget&&i.distributionTarget!=='mixed'&&i.distributionTarget!=='forward'&&i.distribution==='long');
  return <div className="route-readiness"><h3 className="pg-h">{tr("Route readiness")}</h3><div className="route-readiness__grid">{rows.map(row=><div key={row.label}><span>{row.label}</span><strong className={row.ok?'':'is-risk'}>{row.n}</strong><small>{row.ok?tr("Available"):tr("Review setup")}</small></div>)}</div>
    {i?.counterRoute&&i.counterRoute!=='mixed'&&i.onWin!=='counter'&&<p className="hm-note fd-warn">{tr("Enable counterattacking when possession is won to activate this route.")}</p>}
    {conflict&&<p className="hm-note fd-warn">{tr("Distribution length and target conflict. Review the goalkeeper instructions.")}</p>}
    <p className="hm-note">{tr("Counts use occupied phase positions. Match effects also depend on attributes, condition and the opponent.")}</p></div>;
}
