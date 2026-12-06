import type { Instructions } from './instructions';

export const AI_IDENTITIES = ['balanced', 'possession', 'pressing', 'counter', 'direct', 'wide'] as const;
export type AIIdentity = typeof AI_IDENTITIES[number];

/** Stable identity derived from a manager ID (club fallback for legacy matches). */
export function identityFor(name: string): AIIdentity {
  let hash = 2166136261;
  for (const ch of name.trim().toLowerCase()) hash = Math.imul(hash ^ ch.charCodeAt(0), 16777619);
  return AI_IDENTITIES[(hash >>> 0) % AI_IDENTITIES.length];
}

export function identityPlan(plan: Instructions, identity: AIIdentity, minute: number, diff: number, ratio: number, capacity: number, opponent?: Partial<Instructions>, managerKey?: string): Instructions {
  // Never override urgent scoreline plans or a clear underdog's defensive setup.
  if ((minute >= 60 && diff !== 0) || ratio < 0.9 || minute >= 80) return plan;
  const next = { ...plan };
  const personality = managerPersonality(managerKey ?? identity);
  if (minute >= 45 && diff === 0 && ratio >= 1 && personality.risk === 'bold' && plan.mentality === 'balanced') next.mentality = 'positive';
  if (minute >= 45 && diff > 0 && personality.risk === 'cautious') { next.mentality = 'cautious'; return next; }
  if (personality.flexible && (opponent?.press === 'high' || opponent?.onWin === 'counter')) return next;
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

export function managerPersonality(key: string): { risk: 'cautious' | 'balanced' | 'bold'; flexible: boolean } {
  let hash = 0;
  for (const ch of key) hash = (Math.imul(hash, 31) + ch.charCodeAt(0)) >>> 0;
  const risk = (['cautious', 'balanced', 'bold'] as const)[hash % 3];
  return { risk, flexible: Math.floor(hash / 3) % 2 === 0 };
}
