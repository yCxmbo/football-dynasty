import type { Club } from './types';

export type OwnershipKind = 'private' | 'consortium' | 'member' | 'investment' | 'public' | 'sovereign' | 'memberControlled';
export interface Ownership {
  kind: OwnershipKind;
  /** Simulated available funding, not personal net worth or club cash. */
  available: number;
  contributed: number;
  takeoverYear?: number;
  strategy?: 'ambitious' | 'cost';
}
export const OWNERSHIP_LABELS: Record<OwnershipKind, string> = {
  private: 'Private owner', consortium: 'Ownership consortium', member: 'Member-owned club', investment: 'Investment group', public: 'Publicly traded company', sovereign: 'Sovereign investment fund', memberControlled: 'Member-controlled company',
};
const FACTORS: Record<OwnershipKind, number> = { private: 3000, consortium: 2000, member: 800, investment: 5000, public: 3500, sovereign: 8000, memberControlled: 1200 };
/** Explicit simulation defaults, not assertions about actual club ownership. */
export function makeOwnership(kind: OwnershipKind, reputation: number): Ownership {
  return { kind, available: Math.min(50_000_000, Math.round(Math.max(0,reputation) ** 2 * FACTORS[kind])), contributed: 0 };
}
export const protectedOwnership = (kind: OwnershipKind) => kind === 'member' || kind === 'memberControlled';
export const validOwnershipKind = (kind: unknown): kind is OwnershipKind => typeof kind === 'string' && Object.prototype.hasOwnProperty.call(FACTORS, kind);
export function defaultOwnership(c: Club): Ownership {
  // Keep legacy rescue capacity for existing saves; vary fictional clubs only
  // through explicit profiles rather than inventing real-world ownership facts.
  return makeOwnership('private', c.reputation);
}
export const ownershipOf = (c: Club): Ownership => c.ownership ?? defaultOwnership(c);
export function contributeOwnerFunds(c: Club, requested: number): number {
  if (!Number.isFinite(requested) || requested <= 0) return 0;
  const o = c.ownership ??= defaultOwnership(c);
  const amount = Math.max(0, Math.floor(Math.min(requested, o.available)));
  o.available -= amount;
  o.contributed += amount;
  c.balance += amount;
  return amount;
}
