import { careerPersonality } from './career-personality';
import { adjustPlayerTrust, playerTrust } from './player-trust';
import { clubLoyalty } from './transfer-preferences';
import { dateOf } from './windows';
import type { Bid, GameState, Player } from './types';

export interface TransferInterest {
  clubId: string;
  bidId: string;
  buyerId: string;
  noticedOn: string;
  rejectedOn?: string;
}
const COOLDOWN = 28 * 86_400_000;
function eligible(s: GameState, p: Player) {
  return !!s.experimentalIndependentRollover && p.clubId === s.userClubId && p.squad === 'First team' &&
    !p.loan && !p.preContract && !s.transferListed.includes(p.id);
}
function recent(interest: TransferInterest, date: string) {
  return Date.parse(date) - Date.parse(interest.rejectedOn ?? interest.noticedOn) < COOLDOWN;
}
function trackedBid(s: GameState, p: Player, interest: TransferInterest) {
  return s.bids.find(b => b.id === interest.bidId && b.playerId === p.id && b.fromClubId === interest.buyerId);
}

/** Only a real, currently open offer can create interest. No RNG or simulated extra offers. */
export function noticeTransferInterest(s: GameState, p: Player, bid: Bid, date = dateOf(s)): boolean {
  if (!eligible(s,p) || !Number.isFinite(Date.parse(date)) || bid.playerId !== p.id || bid.status !== 'open' ||
      !s.bids.some(b => b === bid) || !(bid.fee > 0) || bid.fromClubId === p.clubId) return false;
  const buyer = s.clubs[bid.fromClubId], club = s.clubs[p.clubId];
  if (!buyer || !club || buyer.reputation - club.reputation < 10) return false;
  const previous = p.transferInterest;
  if (previous?.clubId === p.clubId && (trackedBid(s,p,previous)?.status === 'open' || recent(previous,date))) return false;
  const { ambition, loyalty } = careerPersonality(p);
  const goal = p.careerAmbition;
  const stepUp = goal?.clubId === p.clubId && goal.kind === 'higher-level' && goal.status === 'unmet' ? 4 : 0;
  const appeal = ambition - loyalty + (buyer.reputation - club.reputation - 10) * 0.5 +
    (50 - playerTrust(s,p.id)) * 0.1 - clubLoyalty(s,p) * 8 + stepUp + (p.morale === 'low' ? 3 : 0);
  if (appeal < 9) return false;
  p.transferInterest = { clubId:p.clubId, bidId:bid.id, buyerId:buyer.id, noticedOn:date };
  return true;
}

/** Called specifically on the manager's explicit rejection, before the bid is closed.
 * Expirations, withdrawn offers and competing bids lapsing after a sale are not rejections by the manager. */
export function rejectTransferInterest(s: GameState, p: Player, bid: Bid, date = dateOf(s)): boolean {
  const interest = p.transferInterest;
  if (!eligible(s,p) || !interest || interest.clubId !== p.clubId || interest.rejectedOn ||
      !Number.isFinite(Date.parse(date)) || date < interest.noticedOn || bid.status !== 'open' ||
      trackedBid(s,p,interest) !== bid || !s.clubs[interest.buyerId]) return false;
  interest.rejectedOn = date;
  const pressure = 4 + Math.round((careerPersonality(p).ambition - 1) / 19 * 4);
  if (p.dailyDissatisfaction) p.dailyDissatisfaction.score = Math.min(100, Math.max(0,p.dailyDissatisfaction.score + pressure));
  else p.dailyDissatisfaction = { score:pressure, date };
  adjustPlayerTrust(s,p,-2,date);
  return true;
}

/** Show live interest or a recent disappointment, never a stale or withdrawn bid. */
export function currentTransferInterest(s: GameState, p: Player, date = dateOf(s)): TransferInterest | undefined {
  const interest = p.transferInterest;
  if (!eligible(s,p) || !interest || interest.clubId !== p.clubId || !s.clubs[interest.buyerId]) return undefined;
  const bid = trackedBid(s,p,interest);
  if (interest.rejectedOn) return bid?.status === 'rejected' && recent(interest,date) ? interest : undefined;
  return bid?.status === 'open' ? interest : undefined;
}
