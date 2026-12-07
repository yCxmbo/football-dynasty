import {describe,expect,it} from 'vitest';
import {playerThreats,rankedThreats} from './opposition-threats';
const player=(id:string,slot:string,attributes:Record<string,number>,condition=100,injuredFor=0,suspendedFor=0)=>({slot,p:{id,name:id,attributes,condition,injuredFor,suspendedFor,current:{apps:5,goals:2,assists:1,ratingSum:35}}});
describe('opposition player threats',()=>{
  it('ranks finishing specialists and excludes unavailable players',()=>{
    const profiles=playerThreats([player('a','ST',{Finishing:18,Composure:18,'Off the Ball':18}),player('b','ST',{Finishing:12,Composure:12,'Off the Ball':12}),player('injured','ST',{},100,1),player('suspended','ST',{},100,0,1)]);
    expect(profiles).toHaveLength(2);
    expect(rankedThreats(profiles,'finishing').map(x=>x.player.id)).toEqual(['a','b']);
    expect(profiles[0].markCandidate).toBe(true);
    expect(profiles[0].goals).toBe(2);
  });
  it('identifies weak buildup players and keeps defensive and attacking profiles distinct',()=>{
    const profiles=playerThreats([player('cb','CB',{'First Touch':6,Composure:6,Passing:6,Decisions:6,Marking:8,Positioning:8,Tackling:8,Concentration:8}),player('st','ST',{})]);
    expect(profiles[0].pressCandidate).toBe(true);
    expect(profiles[0].defensiveReliability).toBe(8);
    expect(profiles[0].markCandidate).toBe(false);
    expect(profiles[1].defensiveReliability).toBeNull();
    expect(rankedThreats(profiles,'finishing')).toHaveLength(1);
  });
  it('reduces running threat with fatigue without changing raw finishing ability',()=>{
    const a={Pace:18,Acceleration:18,'Off the Ball':18,Dribbling:18,Finishing:15,Composure:15};
    const profiles=playerThreats([player('fit','LW',a),player('tired','LW',a,50)]);
    expect(rankedThreats(profiles,'pace')[0].player.id).toBe('fit');
    expect(profiles[0].threats.find(t=>t.id==='finishing')?.score).toBe(profiles[1].threats.find(t=>t.id==='finishing')?.score);
  });
  it('does not assign outfield attacking threat scores to goalkeepers',()=>{
    const profiles=playerThreats([player('gk','GK',{Finishing:20})]);
    expect(profiles[0].threats).toEqual([]);
    expect(profiles[0].markCandidate).toBe(false);
  });
});
