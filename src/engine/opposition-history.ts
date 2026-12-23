import type {SideScoreStates} from './opposition-score-state';
import type { Fixture, MatchResult } from './types';
export interface HistoryRow {id:string;date:string;opponentId:string;venue:'home'|'away'|'neutral';result:'W'|'D'|'L';gf:number;ga:number;xg:number;xga:number;possession:number;shots:number;shotsAgainst:number;passAcc:number;formation?:string;passing?:string;press?:string;mentality?:string;model?:'live'|'quick';scoreStates?:SideScoreStates}
export function historicalMatches(fixtures:Fixture[],clubId:string,before?:Fixture):HistoryRow[]{
  return fixtures.filter(f=>f.result&&f.comp!=='friendly'&&(f.homeId===clubId||f.awayId===clubId)&&(!before||(f.id!==before.id&&f.matchday<before.matchday))).sort((a,b)=>b.date.localeCompare(a.date)||b.matchday-a.matchday||b.id.localeCompare(a.id)).map(f=>{
    const r=f.result!,i=f.homeId===clubId?0:1,j=1-i, gf=r.score[i],ga=r.score[j],t=r.tacticalSnapshot?.sides[i];
    return {id:f.id,date:f.date,opponentId:i===0?f.awayId:f.homeId,venue:f.neutral?'neutral':i===0?'home':'away',result:gf>ga?'W':gf<ga?'L':'D',gf,ga,xg:r.stats.xg[i],xga:r.stats.xg[j],possession:r.stats.possession[i],shots:r.stats.shots[i],shotsAgainst:r.stats.shots[j],passAcc:r.stats.passAcc[i],formation:t?.formation,passing:t?.passing,press:t?.press,mentality:t?.mentality,model:r.tacticalSnapshot?.model,scoreStates:r.scoreStates?.[i]};
  });
}
export function summarizeHistory(rows:HistoryRow[]){
  const n=rows.length, sum=(k:'gf'|'ga'|'xg'|'xga'|'possession'|'shots'|'shotsAgainst'|'passAcc')=>rows.reduce((a,r)=>a+r[k],0);
  const avg=(k:Parameters<typeof sum>[0])=>n?sum(k)/n:null;
  return {n,w:rows.filter(r=>r.result==='W').length,d:rows.filter(r=>r.result==='D').length,l:rows.filter(r=>r.result==='L').length,gf:sum('gf'),ga:sum('ga'),xg:avg('xg'),xga:avg('xga'),possession:avg('possession'),shots:avg('shots'),shotsAgainst:avg('shotsAgainst'),passAcc:avg('passAcc'),cleanSheets:rows.filter(r=>r.ga===0).length};
}
export function historicalTendencies(rows:HistoryRow[],key:'formation'|'passing'|'press'|'mentality'){
  const counts=new Map<string,number>();
  for(const r of rows){const value=r[key];if(value)counts.set(value,(counts.get(value)??0)+1);}
  return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
export function snapshotSide(formation:string,instr?:{passing?:string;press?:string;mentality?:string}):NonNullable<MatchResult['tacticalSnapshot']>['sides'][number]{
  return {formation,...(instr?{passing:instr.passing,press:instr.press,mentality:instr.mentality}:{})};
}
