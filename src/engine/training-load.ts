import type { Player, Training } from './types';
export function individualLoad(t: Training, p: Pick<Player,'id'>): number {
  const focus = t.individualLoad?.[p.id] ?? 'normal';
  return focus === 'light' ? 0.6 : focus === 'heavy' ? 1.25 : 1;
}
export function trainingLearningFactor(t: Training, p: Player): number {
  return individualLoad(t,p) * (1 - Math.min(100,Math.max(0,p.trainingFatigue ?? 0))*0.005);
}
export function projectedTrainingFatigue(t: Training, p: Player, medicalFactor=1): number {
  const sessions = Object.values(t.week).flat();
  const load = sessions.reduce((n,s)=>n+(s==='match'||s==='rest'||s==='recovery'?0:s==='fitness'?2:1),0);
  const rest = sessions.filter(s=>s==='rest'||s==='recovery').length;
  const intensity = {low:0.7,normal:1,high:1.3}[t.intensity];
  const fitness = Math.max(0,Math.min(100,p.condition ?? 100));
  const tolerance = 0.85 + Math.max(1,Math.min(20,p.attributes['Natural Fitness'] ?? 10))*0.015;
  const stress = load*intensity*individualLoad(t,p)*medicalFactor/tolerance*(1+(100-fitness)/200);
  const recovery = 6 + rest*2;
  return Math.max(0,Math.min(100,(p.trainingFatigue ?? 0)*0.65 + stress - recovery));
}
export function trainingLoadWeek(t: Training, squad: Player[], medicalFactor:(p:Player)=>number=()=>1) {
  for (const p of squad) {
    if (p.squad !== 'First team') continue;
    p.trainingFatigue = p.injuredFor > 0 ? Math.max(0,(p.trainingFatigue ?? 0)-8) : projectedTrainingFatigue(t,p,medicalFactor(p));
    // Only excessive accumulated training stress reduces match condition.
    if (p.injuredFor === 0 && p.trainingFatigue > 25) p.condition = Math.max(20,(p.condition ?? 100)-Math.min(8,Math.round((p.trainingFatigue-25)*0.12)));
  }
}
export function individualInjuryWeight(p: Player): number {
  return p.hidden.injuryProneness * (1+Math.min(100,Math.max(0,p.trainingFatigue ?? 0))*0.01);
}
