import { describe, expect, it } from 'vitest';
import { FORMATIONS, FORMATION_LAYOUT, shapeMap, slotsOf, type Formation } from './match';

const formations = Object.keys(FORMATIONS) as Formation[];

describe('match engine formation geometry', () => {
  it('defines eleven unique pitch slots for every supported formation', () => {
    for (const formation of formations) {
      const slots = slotsOf(formation);
      expect(slots, formation).toHaveLength(11);
      expect(slots[0], formation).toBe('GK');
      expect(FORMATION_LAYOUT[formation], formation).toHaveLength(11);
      for (const [x, y] of FORMATION_LAYOUT[formation]) {
        expect(x, `${formation} x coordinate`).toBeGreaterThanOrEqual(0);
        expect(x, `${formation} x coordinate`).toBeLessThanOrEqual(100);
        expect(y, `${formation} y coordinate`).toBeGreaterThanOrEqual(0);
        expect(y, `${formation} y coordinate`).toBeLessThanOrEqual(100);
      }
    }
  });

  it('maps every formation to every other formation without losing or duplicating a player', () => {
    for (const from of formations) {
      for (const to of formations) {
        const mapping = shapeMap(from, to);
        expect(mapping, `${from} to ${to}`).toHaveLength(11);
        expect(mapping[0], `${from} to ${to} keeps the goalkeeper`).toBe(0);
        expect(new Set(mapping).size, `${from} to ${to} has unique destination slots`).toBe(11);
        expect(mapping.every((slot) => slot >= 0 && slot < 11), `${from} to ${to} stays in range`).toBe(true);
      }
    }
  });

  it('returns the same cached mapping for repeated shape changes', () => {
    const first = shapeMap('4-3-3', '4-4-2');
    const second = shapeMap('4-3-3', '4-4-2');
    expect(second).toBe(first);
  });
});
