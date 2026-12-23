import {choice,encodeShare,envelope,object,shareName,uniqueShareName} from './share-format';
import {DEFAULT_ROUTINES,CORNERS,FREE_KICKS,BODIES,ROUTINE_KINDS,CORNER_SIDES,OTHER_RESTART_KINDS,SPECIALIST_DUTIES,type RoutineKind} from './routines';
import {normalizeRestartLayout,type RestartLayout} from './restart-layout';
import {isFormation,shapeMap,type Formation} from './match';
import {setPiecePlans,SET_PIECE_PLAN_LIMIT,SET_PIECE_NAME_LIMIT,type SetPiecePlan} from './set-piece-library';
import type {GameState} from './types';

const enumFields={
  corner:CORNERS.map(o=>o.id),fk:FREE_KICKS.map(o=>o.id),bodies:BODIES.map(o=>o.id),
  cornerDelivery:['mixed','inswing','outswing'],cornerMarking:['mixed','zonal','man','hybrid'],cornerPosts:['none','near','far','both'],
  fkDefence:['mixed','wall','aerial','short-cover'],throwIn:['mixed','short','long','quick'],throwDefence:['mixed','press','aerial','compact']
};
const idFields=['cornerTarget','cornerOutlet','fkTarget','fkTaker','throwTaker','throwTarget'];
const fieldKeys=[...Object.keys(enumFields),...idFields];
const phaseFields:Record<RoutineKind,readonly string[]>={
  corner:['corner','bodies','cornerDelivery','cornerTarget'],cornerDefence:['cornerMarking','cornerPosts','cornerOutlet'],
  fk:['fk','bodies','fkTarget','fkTaker'],fkDefence:['fkDefence'],throwIn:['throwIn','throwTaker','throwTarget'],throwDefence:['throwDefence']
};
const priorityKinds=['pen','fk','corner','cornerLeft','cornerRight'] as const;
type MapId=(raw:unknown)=>string|undefined;
const slotId=(raw:unknown):string=>{
  if(typeof raw!=='string'||!/^slot:(?:[1-9]|10)$/.test(raw))throw Error('invalid');
  return raw;
};
function fields(raw:Record<string,unknown>,keys:readonly string[],map:MapId){
  const out:Record<string,unknown>={};
  for(const k of keys){
    if(raw[k]===undefined)continue;
    if(idFields.includes(k)){const id=map(raw[k]);if(id)out[k]=id;}
    else {const allowed=enumFields[k as keyof typeof enumFields];out[k]=choice<string>(raw[k],allowed);}
  }
  return out;
}
function layout(raw:unknown,map:MapId):RestartLayout|undefined {
  if(raw===undefined)return;
  if(!Array.isArray(raw)||!raw.length||raw.length>10)throw Error('invalid');
  // Validate geometry and source identifiers before dropping unavailable assignments.
  const checked=raw.map(v=>{const p=object(v);
    if(typeof p.id!=='string'||!p.id||p.id.length>128||typeof p.x!=='number'||typeof p.y!=='number'||
      ![p.x,p.y].every(n=>Number.isInteger(n)&&n>=5&&n<=95&&n%5===0))throw Error('invalid');
    return {id:p.id,x:p.x,y:p.y};
  });
  if(!normalizeRestartLayout(checked))throw Error('invalid');
  const result=checked.flatMap(p=>{const id=map(p.id);return id?[{...p,id}]:[];});
  return result.length?normalizeRestartLayout(result):undefined;
}
/** Whitelist the entire schema, including side overrides. No unknown property or familiarity can be imported. */
function settings(value:unknown,map:MapId):SetPiecePlan['settings']{
  const raw=object(value),out:Record<string,unknown>={...DEFAULT_ROUTINES,...fields(raw,fieldKeys,map)};
  if(raw.layouts!==undefined){
    const source=object(raw.layouts),layouts:Record<string,RestartLayout>={};
    for(const kind of ROUTINE_KINDS){const l=layout(source[kind],map);if(l)layouts[kind]=l;}
    out.layouts=layouts;
  }
  if(raw.specialists!==undefined){
    const source=object(raw.specialists),specialists:Record<string,string>={};
    for(const {id:k} of SPECIALIST_DUTIES){if(source[k]!==undefined){const id=map(source[k]);if(id)specialists[k]=id;}}
    out.specialists=specialists;
  }
  if(raw.takerPriorities!==undefined){
    const source=object(raw.takerPriorities),priorities:Record<string,string[]>={};
    for(const k of priorityKinds){const a=source[k];if(a===undefined)continue;
      if(!Array.isArray(a)||a.length>(k==='pen'?5:3))throw Error('invalid');
      priorities[k]=[...new Set(a.map(map).filter((id):id is string=>!!id))];
    }
    out.takerPriorities=priorities;
  }
  if(raw.cornerVariants!==undefined){
    const source=object(raw.cornerVariants),sides:Record<string,unknown>={};
    for(const side of CORNER_SIDES){if(source[side]===undefined)continue;
      const v=object(source[side]),next:Record<string,unknown>={};
      for(const phase of ['attack','defence'] as const){if(v[phase]===undefined)continue;
        const p=object(v[phase]),kind=phase==='attack'?'corner':'cornerDefence';
        const base=phase==='attack'?{corner:'mixed',bodies:'normal'}:{};
        const l=layout(p.layout,map);next[phase]={...base,...fields(p,phaseFields[kind],map),...(l?{layout:l}:{})};
      }
      sides[side]=next;
    }
    out.cornerVariants=sides;
  }
  if(raw.restartVariants!==undefined){
    const source=object(raw.restartVariants),sides:Record<string,unknown>={};
    for(const side of CORNER_SIDES){if(source[side]===undefined)continue;
      const v=object(source[side]),next:Record<string,unknown>={};
      for(const kind of OTHER_RESTART_KINDS){if(v[kind]===undefined)continue;
        const p=object(v[kind]),l=layout(p.layout,map);
        next[kind]={settings:fields(object(p.settings),phaseFields[kind],map),...(l?{layout:l}:{})};
      }
      sides[side]=next;
    }
    out.restartVariants=sides;
  }
  return out as unknown as SetPiecePlan['settings'];
}
export interface PortableSetPiece {name:string;formation:Formation;settings:SetPiecePlan['settings']}
type LineupContext=Pick<GameState,'formation'|'lineup'|'players'|'userClubId'>;
function eligible(s:LineupContext,index:number):string|undefined{
  const id=s.lineup[index],p=s.players[id];
  return index>0&&index<11&&p&&p.clubId===s.userClubId&&p.pos!=='GK'?id:undefined;
}
export function exportSetPieces(s:LineupContext,plan:SetPiecePlan):string{
  const ids=new Map<string,string>();
  for(let i=1;i<=10;i++){const id=eligible(s,i);if(id&&!ids.has(id))ids.set(id,'slot:'+i);}
  const portable=settings(plan.settings,raw=>typeof raw==='string'?ids.get(raw):undefined);
  return encodeShare('set-piece',{name:shareName(plan.name,SET_PIECE_NAME_LIMIT),formation:s.formation,settings:portable});
}
export function readSetPieces(text:string):PortableSetPiece|undefined{
  try{
    const raw=envelope(text,'set-piece');
    if(typeof raw.formation!=='string'||raw.formation.length>2048||!isFormation(raw.formation))return;
    return {name:shareName(raw.name,SET_PIECE_NAME_LIMIT),formation:raw.formation,settings:settings(raw.settings,slotId)};
  }catch{return;}
}
export function resolveSharedSetPieces(s:LineupContext,plan:PortableSetPiece):SetPiecePlan['settings']{
  const mapped=shapeMap(plan.formation,s.formation),used=new Set<string>();
  const slots=new Map<string,string>();
  for(let i=1;i<=10;i++){const id=eligible(s,mapped[i]);if(id&&!used.has(id)){used.add(id);slots.set('slot:'+i,id);}}
  return settings(plan.settings,raw=>slots.get(slotId(raw)));
}
export function importSetPieces(s:GameState,text:string):boolean{
  const plan=readSetPieces(text),library=setPiecePlans(s);
  if(!plan||library.length>=SET_PIECE_PLAN_LIMIT)return false;
  const resolved=resolveSharedSetPieces(s,plan),name=uniqueShareName(plan.name,library.map(p=>p.name),SET_PIECE_NAME_LIMIT);
  s.setPieceLibrary={...s.setPieceLibrary,[s.userClubId]:[...library,{name,settings:resolved}]};
  return true;
}
