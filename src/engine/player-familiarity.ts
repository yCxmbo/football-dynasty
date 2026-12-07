import type { Player, PlayerRating } from './types';
import type { Formation } from './match';
export function playerShapeKnowledge(p: Player, shape: Formation): number {
  return p.tacticalKnowledge?.clubId === p.clubId ? p.tacticalKnowledge.formations[shape] ?? 50 : 50;
}
export function lineupKnowledgeFactor(xi: Player[], shapes: Formation[]): number {
  if (!xi.length || !shapes.length) return 1;
  const distinct = [...new Set(shapes)];
  const mean = xi.reduce((sum,p) => sum + distinct.reduce((n,f) => n + playerShapeKnowledge(p,f),0)/distinct.length,0)/xi.length;
  return 1 + (mean-50)*0.0002;
}
export function learnPlayerShapes(p: Player, shapes: Formation[], minutes: number) {
  if (!(minutes > 0)) return;
  if (p.tacticalKnowledge?.clubId !== p.clubId) p.tacticalKnowledge = { clubId: p.clubId, formations: {} };
  for (const f of new Set(shapes)) p.tacticalKnowledge.formations[f] = Math.min(100, playerShapeKnowledge(p,f) + 6*Math.min(90,minutes)/90);
}
export function learnAppearanceShapes(players: Record<string, Player>, ratings: PlayerRating[], clubId: string, shapes: Formation[]) {
  for (const r of ratings) {
    const p = players[r.playerId];
    if (p?.clubId === clubId) learnPlayerShapes(p, shapes, r.minutes);
  }
}
