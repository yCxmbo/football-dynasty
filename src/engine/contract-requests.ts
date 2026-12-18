import { careerPersonality } from './career-personality';
import { adjustPlayerTrust } from './player-trust';
import { dateOf } from './windows';
import type { GameState, Player } from './types';

export type ContractRequestKind = 'security' | 'wage';
export type ContractRequestStatus = 'pending' | 'fulfilled' | 'declined' | 'expired' | 'withdrawn';
export interface ContractRequest {
  clubId: string;
  kind: ContractRequestKind;
  target: number;
  askedOn: string;
  dueOn: string;
  status: ContractRequestStatus;
  closedOn?: string;
}
export type ContractRequestEvent = 'opened' | 'fulfilled' | 'expired' | 'withdrawn';
const DAY = 86_400_000;
const days = (a: string,b: string) => (Date.parse(b)-Date.parse(a))/DAY;
const REQUEST_DAYS = 28;
const COOLDOWN_DAYS = 60;

function eligible(s: GameState, p: Player): boolean {
  return !!s.experimentalIndependentRollover && p.clubId === s.userClubId && p.squad === 'First team' &&
    !p.loan && !p.preContract && !s.transferListed.includes(p.id);
}

export function currentContractRequest(s: GameState, p: Player): ContractRequest | undefined {
  return s.experimentalIndependentRollover && p.clubId === s.userClubId && p.contractRequest?.clubId === p.clubId ? p.contractRequest : undefined;
}

function meets(p: Player, request: ContractRequest): boolean {
  return request.kind === 'security' ? p.contractEnd >= request.target : p.wage >= request.target;
}

function close(s: GameState, p: Player, request: ContractRequest, status: Exclude<ContractRequestStatus,'pending'>, date: string) {
  p.contractRequest = { ...request, status, closedOn:date };
  const delta = status === 'fulfilled' ? 5 : status === 'declined' ? -4 : status === 'expired' ? -6 : 0;
  if (delta) {
    adjustPlayerTrust(s,p,delta,date);
    if (p.dailyDissatisfaction) p.dailyDissatisfaction.score = Math.max(0, Math.min(100,p.dailyDissatisfaction.score - delta));
  }
}

/** Called after an accepted contract, not while previewing or rejecting an offer. */
export function settleContractRequest(s: GameState, p: Player, date: string): boolean {
  const request = currentContractRequest(s,p);
  if (!request || request.status !== 'pending' || !eligible(s,p) || date < request.askedOn || date > request.dueOn || !meets(p,request)) return false;
  close(s,p,request,'fulfilled',date);
  return true;
}

export function declineContractRequest(s: GameState, playerId: string, askedOn: string): boolean {
  const p = s.players[playerId];
  if (!p || !eligible(s,p)) return false;
  const request = currentContractRequest(s,p), date = dateOf(s);
  if (!request || request.status !== 'pending' || request.askedOn !== askedOn || !Number.isFinite(Date.parse(date)) || date < request.askedOn || date > request.dueOn) return false;
  close(s,p,request,'declined',date);
  return true;
}

/** A player can have one request, with a fixed target and 28-day deadline.
 * Quote the existing renewal market only if a wage request is plausible. */
export function progressContractRequest(s: GameState, p: Player, date: string, wageQuote: () => number, canRenew: boolean): ContractRequestEvent | undefined {
  if (!s.experimentalIndependentRollover || p.clubId !== s.userClubId || !Number.isFinite(Date.parse(date))) return undefined;
  const request = currentContractRequest(s,p);
  const leaving = s.inbox.some(m => m.choice?.kind === 'request' && m.choice.question === 'leave' && m.choice.playerId === p.id && m.choice.answered === undefined);
  if (request?.status === 'pending') {
    if (date < request.askedOn) return undefined;
    if (!eligible(s,p) || !canRenew || leaving) { close(s,p,request,'withdrawn',date); return 'withdrawn'; }
    if (date > request.dueOn) { close(s,p,request,'expired',date); return 'expired'; }
    if (settleContractRequest(s,p,date)) return 'fulfilled';
    return undefined;
  }
  if (!eligible(s,p) || !canRenew || leaving || (request && days(request.closedOn ?? request.askedOn,date) < COOLDOWN_DAYS)) return undefined;
  const ambition = p.careerAmbition;
  let kind: ContractRequestKind, target: number;
  if (ambition?.clubId === p.clubId && ambition.kind === 'contract-security' && ambition.status === 'unmet' &&
      p.contractEnd < ambition.target && days(ambition.startedOn,date) >= 14) {
    kind = 'security'; target = ambition.target;
  } else {
    if (careerPersonality(p).ambition < 14 || (p.dailyDissatisfaction?.score ?? 0) < 35 || !(p.wage > 0)) return undefined;
    const quote = wageQuote();
    if (!Number.isFinite(quote) || quote < p.wage * 1.25) return undefined;
    kind = 'wage'; target = Math.round(quote);
  }
  p.contractRequest = { clubId:p.clubId, kind, target, askedOn:date, dueOn:new Date(Date.parse(date)+REQUEST_DAYS*DAY).toISOString().slice(0,10), status:'pending' };
  return 'opened';
}
