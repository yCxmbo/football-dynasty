import type {Instructions} from './instructions';
export const SCORE_STATES=['leading','level','trailing'] as const;
export type ScoreState=typeof SCORE_STATES[number];
export interface ScoreStateBucket {
  minutes:number;gf:number;ga:number;xg:number;xga:number;
  highPress:number;highLine:number;counter:number;formations:Record<string,number>;
}
export type SideScoreStates=Partial<Record<ScoreState,ScoreStateBucket>>;
export type MatchScoreStates=[SideScoreStates,SideScoreStates];
type Pair=readonly [number,number];
type ShapeInstruction={formation:string;instr?:Partial<Instructions>};
const empty=():ScoreStateBucket=>({minutes:0,gf:0,ga:0,xg:0,xga:0,highPress:0,highLine:0,counter:0,formations:{}});
export const scoreState=(diff:number):ScoreState=>diff>0?'leading':diff<0?'trailing':'level';
/** Attribute the whole simulation step to the score at its start (AI steps may span several minutes).
 * No RNG or changes to the simulation. Quick simulations do not call this. */
export function recordScoreState(target:MatchScoreStates,minutes:number,before:Pair,after:Pair,beforeXg:Pair,afterXg:Pair,sides:readonly [ShapeInstruction,ShapeInstruction]){
  if(minutes<=0)return;
  for(const i of [0,1] as const){
    const j=1-i,state=scoreState(before[i]-before[j]),row=target[i][state]??=empty(),side=sides[i];
    row.minutes+=minutes;row.gf+=after[i]-before[i];row.ga+=after[j]-before[j];
    row.xg+=afterXg[i]-beforeXg[i];row.xga+=afterXg[j]-beforeXg[j];
    if(side.instr?.press==='high')row.highPress+=minutes;
    if(side.instr?.line==='high')row.highLine+=minutes;
    if(side.instr?.onWin==='counter')row.counter+=minutes;
    row.formations[side.formation]=(row.formations[side.formation]??0)+minutes;
  }
}
export interface ScoreStateSample extends ScoreStateBucket {state:ScoreState;matches:number}
export function summarizeScoreStates(rows:readonly {scoreStates?:SideScoreStates}[]){
  const samples:ScoreStateSample[]=SCORE_STATES.map(state=>({state,matches:0,...empty()}));
  let tracked=0;
  for(const r of rows){
    let recorded=false;
    for(const s of samples){
      const p=r.scoreStates?.[s.state];if(!p||p.minutes<=0)continue;
      recorded=true;s.matches++;s.minutes+=p.minutes;s.gf+=p.gf;s.ga+=p.ga;s.xg+=p.xg;s.xga+=p.xga;
      s.highPress+=p.highPress;s.highLine+=p.highLine;s.counter+=p.counter;
      for(const [shape,minutes] of Object.entries(p.formations))s.formations[shape]=(s.formations[shape]??0)+minutes;
    }
    if(recorded)tracked++;
  }
  return {played:rows.length,tracked,states:samples};
}
export function stateRate(n:number,minutes:number){return minutes>0?n*90/minutes:null;}
export function stateShare(n:number,minutes:number){return minutes>0?n/minutes:null;}
export function formationUsage(s:ScoreStateBucket){return Object.entries(s.formations).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));}
export interface StateAdvice {state:ScoreState;kind:'press'|'line'|'counter';share:number;minutes:number;matches:number}
/** A conservative evidence gate, not a calibrated prediction. Only observed instruction use
 * leads to an advisory suggestion; no tactic is changed automatically. */
export function scoreStateAdvice(samples:readonly ScoreStateSample[]):StateAdvice[]{
  const advice:StateAdvice[]=[];
  for(const s of samples){
    if(s.matches<3||s.minutes<90)continue;
    for(const [kind,n] of [['press',s.highPress],['line',s.highLine],['counter',s.counter]] as const){
      const share=n/s.minutes;
      if(share>=.6)advice.push({state:s.state,kind,share,minutes:s.minutes,matches:s.matches});
    }
  }
  return advice;
}
