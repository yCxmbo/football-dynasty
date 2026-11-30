/* Rating rules from the design system's brand book ("Player ratings").
   Visible attributes 1–20; hidden Current/Potential Ability 1–200, position-weighted. */

export const ATTRIBUTE_GROUPS = {
  Technical: ['Corners', 'Crossing', 'Dribbling', 'Finishing', 'First Touch', 'Free Kicks', 'Heading', 'Long Shots', 'Marking', 'Passing', 'Penalties', 'Tackling', 'Technique'],
  Mental: ['Aggression', 'Anticipation', 'Bravery', 'Composure', 'Concentration', 'Decisions', 'Determination', 'Flair', 'Leadership', 'Off the Ball', 'Positioning', 'Teamwork', 'Vision', 'Work Rate'],
  Physical: ['Acceleration', 'Agility', 'Balance', 'Jumping Reach', 'Natural Fitness', 'Pace', 'Stamina', 'Strength'],
  Goalkeeping: ['Aerial Reach', 'Command of Area', 'Communication', 'Handling', 'Kicking', 'One on Ones', 'Reflexes', 'Rushing Out', 'Throwing'],
} as const;

export type Position = 'GK' | 'CB' | 'LB' | 'RB' | 'DM' | 'CM' | 'AM' | 'LW' | 'RW' | 'ST';
export type PosGroup = 'GK' | 'CB' | 'FB' | 'DM' | 'CM' | 'AM' | 'W' | 'ST';
export const POS_GROUP: Record<string, PosGroup> = { GK: 'GK', CB: 'CB', LB: 'FB', RB: 'FB', LWB: 'FB', RWB: 'FB', DM: 'DM', CM: 'CM', AM: 'AM', LM: 'W', RM: 'W', LW: 'W', RW: 'W', ST: 'ST' };

export const POSITION_WEIGHTS: Record<PosGroup, { key: string[]; imp: string[] }> = {
  GK: { key: ['Reflexes', 'Handling', 'One on Ones', 'Aerial Reach', 'Positioning', 'Command of Area'], imp: ['Communication', 'Kicking', 'Concentration', 'Decisions', 'Agility', 'Rushing Out'] },
  CB: { key: ['Marking', 'Tackling', 'Heading', 'Positioning', 'Jumping Reach', 'Strength'], imp: ['Anticipation', 'Concentration', 'Bravery', 'Decisions', 'Pace', 'Composure'] },
  FB: { key: ['Tackling', 'Pace', 'Stamina', 'Crossing', 'Positioning', 'Work Rate'], imp: ['Marking', 'Acceleration', 'Dribbling', 'Teamwork', 'Anticipation', 'Passing'] },
  DM: { key: ['Tackling', 'Positioning', 'Passing', 'Anticipation', 'Teamwork', 'Decisions'], imp: ['Marking', 'Concentration', 'Stamina', 'Strength', 'Composure', 'Work Rate'] },
  CM: { key: ['Passing', 'Decisions', 'Vision', 'First Touch', 'Teamwork', 'Stamina'], imp: ['Technique', 'Anticipation', 'Composure', 'Work Rate', 'Tackling', 'Off the Ball'] },
  AM: { key: ['Passing', 'Vision', 'Technique', 'First Touch', 'Decisions', 'Flair'], imp: ['Dribbling', 'Off the Ball', 'Composure', 'Long Shots', 'Agility', 'Anticipation'] },
  W: { key: ['Dribbling', 'Pace', 'Acceleration', 'Crossing', 'Technique', 'Flair'], imp: ['Agility', 'Off the Ball', 'First Touch', 'Passing', 'Finishing', 'Work Rate'] },
  ST: { key: ['Finishing', 'Off the Ball', 'Composure', 'First Touch', 'Anticipation', 'Acceleration'], imp: ['Heading', 'Dribbling', 'Strength', 'Technique', 'Pace', 'Decisions'] },
};

const GK_ATTRS: readonly string[] = ATTRIBUTE_GROUPS.Goalkeeping;
const TECH: readonly string[] = ATTRIBUTE_GROUPS.Technical;

export function attributeWeight(attr: string, pos: string): 0 | 1 | 2 | 3 {
  const group = POS_GROUP[pos] ?? 'CM';
  const g = POSITION_WEIGHTS[group];
  if (g.key.includes(attr)) return 3;
  if (g.imp.includes(attr)) return 2;
  const isGK = group === 'GK';
  if (!isGK && GK_ATTRS.includes(attr)) return 0;
  if (isGK && TECH.includes(attr) && attr !== 'Passing' && attr !== 'First Touch') return 0;
  return 1;
}

/** Position-weighted average of 1–20 attributes → Current Ability 1–200. */
const WEIGHTS = new Map<string, Map<string, number>>();
export function abilityFromAttributes(attributes: Record<string, number>, pos: string): number {
  let table = WEIGHTS.get(pos);
  if (!table) { table = new Map(); WEIGHTS.set(pos, table); }
  let sum = 0, w = 0;
  for (const k in attributes) {
    let wt = table.get(k);
    if (wt === undefined) { wt = attributeWeight(k, pos); table.set(k, wt); }
    sum += attributes[k] * wt; w += wt;
  }
  if (!w) return 1;
  return clamp(Math.round(((sum / w - 1) / 19) * 199 + 1), 1, 200);
}

/** The weight an attribute has for a position (cached). */
export function weightFor(attr: string, pos: string): number {
  let table = WEIGHTS.get(pos);
  if (!table) { table = new Map(); WEIGHTS.set(pos, table); }
  let wt = table.get(attr);
  if (wt === undefined) { wt = attributeWeight(attr, pos); table.set(attr, wt); }
  return wt;
}
/** Ability kept up to date as attributes change one point at a time (the same result as abilityFromAttributes). */
export function abilityTracker(attributes: Record<string, number>, pos: string) {
  let sum = 0, w = 0;
  for (const k in attributes) { const wt = weightFor(k, pos); sum += attributes[k] * wt; w += wt; }
  return {
    change(attr: string, by: number) { sum += by * weightFor(attr, pos); },
    get ability() { return w ? clamp(Math.round(((sum / w - 1) / 19) * 199 + 1), 1, 200) : 1; },
  };
}

export function clamp(n: number, lo: number, hi: number) { return Math.max(lo, Math.min(hi, n)); }

/** Attribute level (1–20) that corresponds to an ability (1–200). */
export function levelForAbility(ca: number) { return ((ca - 1) / 199) * 19 + 1; }
