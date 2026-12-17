/** Gameplay estimates, not clinical prognosis. Existing injury severity
 * selects the injury family; a deterministic hash varies duration within
 * that family's range without consuming match RNG. */
export const INJURY_DURATION_RANGES: Readonly<Record<string, readonly [number, number]>> = {
  'Knock': [2, 5], 'Bruised ankle': [3, 7], 'Tight hamstring': [3, 7],
  'Dead leg': [2, 6], 'Minor back spasm': [3, 8],
  'Hamstring strain': [10, 24], 'Calf strain': [10, 24],
  'Groin strain': [10, 28], 'Thigh strain': [10, 24], 'Sprained ankle': [10, 28],
  'Torn hamstring': [28, 56], 'Ankle ligament damage': [28, 56],
  'Knee ligament sprain': [21, 49], 'Broken toe': [21, 42],
  'Broken metatarsal': [42, 84], 'Torn knee ligament': [120, 240], 'Achilles injury': [120, 240],
};

export function calibratedInjuryDays(type: string, severity: number, seed: string): number {
  const range = INJURY_DURATION_RANGES[type];
  if (!range) return Math.max(1, Math.round(severity * 3));
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const [min, max] = range;
  return min + (h >>> 0) % (max - min + 1);
}
