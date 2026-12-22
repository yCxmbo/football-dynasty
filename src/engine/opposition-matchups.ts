import { layoutOf, shapeMap, slotsOf, type Formation } from './match';
import { phaseFormation, type PhaseRoleSource, type RolePhase } from './phase-roles';
import type { Instructions } from './instructions';
import type { Lane } from './tactical-analysis';
import type { Player } from './types';

type MatchupPlayer=Pick<Player,'id'|'name'|'attributes'>;
type Point={slot:number;position:string;player:MatchupPlayer;x:number;y:number};
export interface LaneMatchup {lane:Lane; attackers:Point[]; defenders:Point[]; edge:number}
export interface ProjectedDuel {attacker:Point; defender:Point; distance:number; ourRating?:number; theirRating?:number}
export interface MatchupSuggestion {lane:Lane; kind:'attack'|'defence'; change:Partial<Instructions>}
export const MATCHUP_LANES:Lane[]=['left','centre','right'];
const laneOf=(x:number):Lane=>x<100/3?'left':x>200/3?'right':'centre';
const score=(p:MatchupPlayer,keys:string[])=>keys.reduce((sum,k)=>sum+Math.max(1,Math.min(20,p.attributes[k]??10)),0)/keys.length;
const attackKeys=['Dribbling','Acceleration','Off the Ball','Technique'];
const defenceKeys=['Marking','Tackling','Positioning','Pace'];

/** Both teams are plotted from the user's attacking direction, so the opponent's
 * left is our right. Numerical edges reflect fixed projected positions only.
 * Opponent individual attribute estimates are withheld until high scouting confidence. */
export function oppositionMatchups(source:PhaseRoleSource, phase:RolePhase, xi:readonly (MatchupPlayer|undefined|null)[], opponentFormation:Formation, opponent:readonly (MatchupPlayer|undefined|null)[], confidence:{lineup:number;attributes:number}){
  const formation=phaseFormation(source,phase),mapped:(MatchupPlayer|undefined|null)[]=[];
  shapeMap(source.formation,formation).forEach((j,i)=>{mapped[j]=xi[i];});
  const points=(f:Formation,players:readonly (MatchupPlayer|undefined|null)[],mirror:boolean):Point[]=>layoutOf(f).flatMap(([x,y],slot)=>{
    const player=players[slot];return player?[{slot,position:slotsOf(f)[slot],player,x:mirror?100-x:x,y:mirror?100-y:y}]:[];
  });
  const ours=points(formation,mapped,false),theirs=points(opponentFormation,opponent,true);
  const complete=ours.length===11&&theirs.length===11;
  const reliable=complete&&confidence.lineup>=50;
  const attack=phase==='attack';
  const attackers=(attack?ours:theirs).filter(p=>p.slot!==0&&(attack?p.y<=45:p.y>=55));
  const defenders=(attack?theirs:ours).filter(p=>p.slot!==0&&(attack?p.y<=45:p.y>=55));
  const lanes:LaneMatchup[]=MATCHUP_LANES.map(lane=>{
    const a=attackers.filter(p=>laneOf(p.x)===lane),d=defenders.filter(p=>laneOf(p.x)===lane);
    return {lane,attackers:a,defenders:d,edge:a.length-d.length};
  });
  const duels:ProjectedDuel[]=[];
  if(reliable){
    for(const attacker of attackers){
      const nearest=defenders.map(defender=>({defender,distance:Math.hypot(attacker.x-defender.x,attacker.y-defender.y)})).filter(v=>v.distance<=34).sort((a,b)=>a.distance-b.distance||a.defender.slot-b.defender.slot)[0];
      if(!nearest)continue;
      const ourPlayer=attack?attacker.player:nearest.defender.player;
      const theirPlayer=attack?nearest.defender.player:attacker.player;
      duels.push({attacker,...nearest,...(confidence.attributes>=75?{ourRating:score(ourPlayer,attack?attackKeys:defenceKeys),theirRating:score(theirPlayer,attack?defenceKeys:attackKeys)}:{})});
    }
  }
  const ranked=lanes.filter(l=>l.edge>0&&l.attackers.length>0).sort((a,b)=>b.edge-a.edge||b.attackers.length-a.attackers.length);
  const chosen=ranked[0];
  // Do not choose arbitrarily between equally strong central and wide opportunities.
  const tied=chosen&&ranked.some(l=>l!==chosen&&l.edge===chosen.edge&&l.attackers.length===chosen.attackers.length&&(l.lane==='centre')!==(chosen.lane==='centre'));
  const suggestion:MatchupSuggestion|undefined=reliable&&chosen&&!tied?{
    lane:chosen.lane,kind:attack?'attack':'defence',
    change:attack?{approach:chosen.lane==='centre'?'middle':'flanks'}:{defWidth:chosen.lane==='centre'?'narrow':'wide'}
  }:undefined;
  return {formation,opponentFormation,ours,theirs,lanes,duels,complete,reliable,suggestion};
}
