import {DEFAULT_ROUTINES, ROUTINE_KINDS, CORNER_SIDES, OTHER_RESTART_KINDS, type Routines} from './routines';
import {normalizeRestartLayout} from './restart-layout';

export const SET_PIECE_PLAN_LIMIT=12;
export const SET_PIECE_NAME_LIMIT=48;
export interface SetPiecePlan {name:string; settings:Omit<Routines,'familiarity'>}
export interface SetPieceLibraryState {
  userClubId:string;
  routines?:Routines;
  setPieceLibrary?:Record<string,SetPiecePlan[]>;
}
export function setPiecePlans(s:SetPieceLibraryState):readonly SetPiecePlan[]{
  return s.setPieceLibrary?.[s.userClubId]??[];
}
export function snapshotSetPieces(r:Routines|undefined):SetPiecePlan['settings']{
  const {familiarity: _familiarity,...settings}=r??DEFAULT_ROUTINES;
  // Clone assignments and priority lists, not the career's learning history.
  const copy=JSON.parse(JSON.stringify(settings)) as SetPiecePlan['settings'];
  if(copy.layouts){
    const layouts:NonNullable<Routines['layouts']>={};
    for(const kind of ROUTINE_KINDS){
      const layout=normalizeRestartLayout(copy.layouts[kind]);
      if(layout)layouts[kind]=layout;
    }
    copy.layouts=layouts;
  }
  for(const side of CORNER_SIDES){
    for(const kind of OTHER_RESTART_KINDS){const variant=copy.restartVariants?.[side]?.[kind];if(variant)variant.layout=normalizeRestartLayout(variant.layout);}
    const v=copy.cornerVariants?.[side];
    if(v?.attack)v.attack.layout=normalizeRestartLayout(v.attack.layout);
    if(v?.defence)v.defence.layout=normalizeRestartLayout(v.defence.layout);
  }
  return copy;
}
const equalName=(a:string,b:string)=>a.toLowerCase()===b.toLowerCase();
export function validSetPieceName(s:SetPieceLibraryState,name:string,except?:string):boolean{
  const trimmed=name.trim();
  return !!trimmed&&trimmed.length<=SET_PIECE_NAME_LIMIT&&!setPiecePlans(s).some(p=>p.name!==except&&equalName(p.name,trimmed));
}
function write(s:SetPieceLibraryState,plans:SetPiecePlan[]){
  s.setPieceLibrary={...s.setPieceLibrary,[s.userClubId]:plans};
}
export function saveSetPiecePlan(s:SetPieceLibraryState,name:string,duplicateFrom?:string):boolean{
  const plans=setPiecePlans(s),source=duplicateFrom===undefined?undefined:plans.find(p=>p.name===duplicateFrom);
  if(plans.length>=SET_PIECE_PLAN_LIMIT||!validSetPieceName(s,name)||(duplicateFrom!==undefined&&!source))return false;
  write(s,[...plans,{name:name.trim(),settings:snapshotSetPieces(source?.settings??s.routines)}]);
  return true;
}
export function loadSetPiecePlan(s:SetPieceLibraryState,name:string):boolean{
  const plan=setPiecePlans(s).find(p=>p.name===name);
  if(!plan)return false;
  const familiarity=s.routines?.familiarity;
  s.routines={...snapshotSetPieces(plan.settings),...(familiarity?.clubId===s.userClubId?{familiarity}:{})};
  return true;
}
export function renameSetPiecePlan(s:SetPieceLibraryState,from:string,to:string):boolean{
  const plans=setPiecePlans(s);
  if(!plans.some(p=>p.name===from)||!validSetPieceName(s,to,from))return false;
  write(s,plans.map(p=>p.name===from?{...p,name:to.trim()}:p));
  return true;
}
export function replaceSetPiecePlan(s:SetPieceLibraryState,name:string):boolean{
  const plans=setPiecePlans(s);
  if(!plans.some(p=>p.name===name))return false;
  write(s,plans.map(p=>p.name===name?{...p,settings:snapshotSetPieces(s.routines)}:p));
  return true;
}
export function deleteSetPiecePlan(s:SetPieceLibraryState,name:string):boolean{
  const plans=setPiecePlans(s);
  if(!plans.some(p=>p.name===name))return false;
  write(s,plans.filter(p=>p.name!==name));
  return true;
}
