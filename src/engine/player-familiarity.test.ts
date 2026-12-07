import { describe, expect, it } from 'vitest';
import type { Player } from './types';
import { playerShapeKnowledge, lineupKnowledgeFactor, learnPlayerShapes } from './player-familiarity';
const player = () => ({ clubId: 'ash' } as Player);
describe('player tactical familiarity', () => {
  it('starts legacy players at a neutral baseline', () => {
    const p = player();
    expect(playerShapeKnowledge(p, '4-3-3')).toBe(50);
    expect(lineupKnowledgeFactor([p], ['4-3-3'])).toBe(1);
  });
  it('learns by minutes without duplicate formation gains', () => {
    const p = player();
    learnPlayerShapes(p, ['4-3-3', '4-3-3'], 45);
    expect(playerShapeKnowledge(p, '4-3-3')).toBe(53);
    learnPlayerShapes(p, ['4-3-3'], 0);
    expect(playerShapeKnowledge(p, '4-3-3')).toBe(53);
  });
  it('caps learning and resets knowledge at a different club', () => {
    const p = player();
    for (let i=0;i<20;i++) learnPlayerShapes(p,['4-3-3'],90);
    expect(playerShapeKnowledge(p,'4-3-3')).toBe(100);
    expect(lineupKnowledgeFactor([p],['4-3-3'])).toBeCloseTo(1.01);
    p.clubId = 'other';
    expect(playerShapeKnowledge(p,'4-3-3')).toBe(50);
    learnPlayerShapes(p,['4-3-3'],90);
    expect(playerShapeKnowledge(p,'4-3-3')).toBe(56);
  });
});
