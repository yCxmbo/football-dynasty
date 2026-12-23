import type { Fixture, SetPieceOutcome } from './types';
export type Totals={attempts:number;goals:number;xg:number};
const empty=():Totals=>({attempts:0,goals:0,xg:0});
function add(t:Totals,o:SetPieceOutcome){t.attempts++;t.goals+=Number(o.goal);t.xg+=o.xg;}
export const SET_PIECE_KINDS=['corner','free kick','penalty','throw-in'] as const;
export function setPieceReport(fixtures:Fixture[],clubId:string,limit=0){
  const played=fixtures.filter(f=>f.result&&f.comp!=='friendly'&&(f.homeId===clubId||f.awayId===clubId)).sort((a,b)=>b.date.localeCompare(a.date)||b.matchday-a.matchday||b.id.localeCompare(a.id));
  const window=limit>0?played.slice(0,limit):played;
  const tracked=window.filter(f=>Array.isArray(f.result?.analysis?.setPieceOutcomes));
  const totals={for:empty(),against:empty()};
  const kinds=Object.fromEntries(SET_PIECE_KINDS.map(k=>[k,{for:empty(),against:empty()}])) as Record<SetPieceOutcome['kind'],{for:Totals;against:Totals}>;
  const flanks=()=>({left:{for:empty(),against:empty()},right:{for:empty(),against:empty()},unknown:{for:empty(),against:empty()}});
  const cornerFlanks=flanks(),freeKickFlanks=flanks(),throwInFlanks=flanks();
  const routines={attack:{} as Record<string,Totals>,defence:{} as Record<string,Totals>};
  const players:Record<string,{deliveries:number;receipts:number;goals:number;assists:number}>={};
  const trend=tracked.map(f=>{
    const side=f.homeId===clubId?0:1, row={id:f.id,date:f.date,for:empty(),against:empty()};
    for(const o of f.result!.analysis!.setPieceOutcomes!){
      const direction=o.side===side?'for':'against';
      add(totals[direction],o);add(kinds[o.kind][direction],o);add(row[direction],o);
      const byFlank=o.kind==='corner'?cornerFlanks:o.kind==='free kick'?freeKickFlanks:o.kind==='throw-in'?throwInFlanks:undefined;
      if(byFlank)add(byFlank[o.restartSide??'unknown'][direction],o);
      const group=direction==='for'?routines.attack:routines.defence;
      const key=direction==='for'?o.attackKey:o.defenceKey;
      add(group[key]??=empty(),o);
      if(direction==='for'){
        const player=(id:string)=>players[id]??={deliveries:0,receipts:0,goals:0,assists:0};
        if(o.takerId){const p=player(o.takerId);p.deliveries++;if(o.goal&&o.receiverId&&o.receiverId!==o.takerId)p.assists++;}
        if(o.receiverId){const p=player(o.receiverId);p.receipts++;if(o.goal)p.goals++;}
      }
    }
    return row;
  }).reverse();
  return {played:window.length,tracked:tracked.length,totals,kinds,cornerFlanks,freeKickFlanks,throwInFlanks,routines,players,trend};
}
export function conversionRate(t:Totals){return t.attempts?100*t.goals/t.attempts:null;}
