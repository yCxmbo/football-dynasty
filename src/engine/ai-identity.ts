import type { Instructions } from './instructions';

export const AI_IDENTITIES = ['balanced', 'possession', 'pressing', 'counter', 'direct', 'wide'] as const;
export type AIIdentity = typeof AI_IDENTITIES[number];

/** Stable club-level proxy until individual manager identities are persisted. */
export function identityFor(name: string): AIIdentity {
  let hash = 2166136261;
  for (const ch of name.trim().toLowerCase()) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return AI_IDENTITIES[(hash >>> 0) % AI_IDENTITIES.length];
}

export function identityPlan(plan: Instructions, identity: AIIdentity, minute: number, diff: number, ratio: number, capacity: number, opponent?: Partial<Instructions>): Instructions {
  // Never override urgent scoreline plans or a clear underdog's defensive setup.
  if ((minute >= 60 && diff !== 0) || ratio < 0.9 || minute >= 80) return plan;
  const next = { ...plan };
  switch (identity) {
    case 'possession':
      if (opponent?.press !== 'high' && opponent?.line !== 'high') { next.passing = 'short'; next.tempo = 'slow'; next.finalThird = 'patient'; }
      break;
    case 'pressing':
      if (capacity >= 0.95 && opponent?.onWin !== 'counter' && opponent?.passing !== 'direct' && opponent?.tempo !== 'fast' && opponent?.width !== 'wide' && opponent?.approach !== 'flanks') { next.press = 'high'; next.onLoss = 'counterpress'; next.block = 'high'; }
      break;
    case 'counter':
      next.onWin = 'counter'; next.line = 'deep'; next.block = 'low'; next.onLoss = 'regroup';
      break;
    case 'direct':
      next.passing = 'direct'; next.tempo = 'fast';
      break;
    case 'wide':
      next.width = 'wide'; next.approach = 'flanks';
      break;
  }
  return next;
}
