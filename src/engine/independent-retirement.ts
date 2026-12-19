import type { GameState, Player, RetiredPlayerArchive } from './types';
import { chooseRetirementPath, retirementClubHistory } from './retirement-pathways';
import { addFormerPlayer } from './managers';
import { asClub, isHuman } from './humans';
import { fansOf } from './fans';
import { keepMessage } from './prefs';
import { formatDate } from './fixtures';

/** Called only while installing a newly validated retirement archive. The
 * surrounding retirement/rollover guard prevents duplicate jobs and tributes. */
export function registerIndependentRetirement(s:GameState,p:Player,archive:RetiredPlayerArchive):void {
  if (!s.experimentalIndependentRollover) return;
  const clubs=retirementClubHistory(archive.independentCareer);
  const tributes=clubs.filter(c=>c.apps>=100 && s.clubs[c.clubId]);
  if (tributes.length) archive.tributeClubIds=tributes.map(c=>c.clubId);
  const path=chooseRetirementPath(p,archive);
  if (path?.kind==='manager') {
    const mgr=addFormerPlayer(s,p,s.clubs[path.clubId]?.name ?? archive.independentCareer.find(r=>r.clubId===path.clubId)?.club ?? path.clubId,path);
    mgr.formerPlayerId=p.id;
    archive.postCareer={kind:'manager',clubId:path.clubId,managerId:mgr.id};
  } else if (path?.kind==='staff' && s.clubs[path.clubId]) {
    archive.postCareer=path;
  }
  const recipients=new Set([p.clubId,...tributes.map(c=>c.clubId)]);
  for (const clubId of recipients) {
    if (!s.clubs[clubId] || !isHuman(s,clubId)) continue;
    asClub(s,clubId,()=>{
      const tribute=tributes.find(c=>c.clubId===clubId);
      if (tribute) {
        const fans=fansOf(s);
        fans.mood=Math.min(100,fans.mood+(tribute.tier==='club-legend'?3:2));
        fans.notes=[`Supporters pay tribute to ${p.name}.`,...fans.notes].slice(0,6);
      }
      const message={category:'media' as const,from:'Club media',playerId:p.id,
        subject:tribute?'Club pays tribute to retiring player':'Player retirement',
        body:[`${p.name} has retired from professional football.`,
          ...(tribute ? [`The club celebrates ${tribute.apps} competitive appearances and ${tribute.goals} goals in his career here.`] : []),
          ...(archive.postCareer?.kind==='manager' ? ['The former player has entered the manager job market.'] :
            archive.postCareer?.kind==='staff' && archive.postCareer.clubId===clubId ? ['The former player may return to the club as staff after a year away.'] : [])],
        link:{screen:'player',id:p.id,label:'Retired player profile'}};
      if (keepMessage(s,message)) {
        s.inbox.unshift({...message,id:`m${s.nextId++}`,date:formatDate(archive.retiredOn),unread:true});
        if(s.inbox.length>80)s.inbox.length=80;
      }
    });
  }
}
