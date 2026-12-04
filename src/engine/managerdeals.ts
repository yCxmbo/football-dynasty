/* Deals between the two managers of a hot-seat save: buy, borrow (or swap) a player from the other manager. The
   offer arrives in their inbox as a question for their turn: accept, reject or ask for more (25% more). A higher
   asking price goes back to you to pay or walk away. When a deal is agreed it goes through at once, with each
   club's money, ledger and squad updated, as long as your window is open and you can still afford it.
   The player agrees to his usual wage demand. */
import { pName } from './namesakes';
import { formatDate } from './fixtures';
import { asClub, hotSeat, isHuman } from './humans';
import { takeOnLoan } from './loans';
import { signingBlocked } from './rules';
import { completeTransfer, expectedRole, wageDemand, windowOpen } from './transfers';
import type { GameState, InboxMessage } from './types';

export interface ManagerOffer {
  id: string; kind: 'transfer' | 'loan'; playerId: string; buyerId: string; sellerId: string;
  /** Fee (a loan fee for a loan), and one of the buyer's players going the other way. */ fee: number; swapPlayerId?: string;
  status: 'open' | 'countered' | 'accepted' | 'rejected' | 'withdrawn' | 'failed'; note?: string;
}
const m1 = (n: number) => `${Math.round(n / 1e5) / 10}M`;
const managerOf = (s: GameState, clubId: string) => hotSeat(s)?.humans.find((h) => h.clubId === clubId)?.managerName ?? '';
const todayOf = (s: GameState) => s.today ?? s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '';

/** The other manager's club, if this player plays for it. */
export function otherManagersPlayer(s: GameState, playerId: string) {
  const p = s.players[playerId];
  return !!p && !!hotSeat(s) && p.clubId !== s.userClubId && isHuman(s, p.clubId) && !p.loan;
}
export const offersFor = (s: GameState) => (s.managerOffers ?? []).filter((o) => o.buyerId === s.userClubId || o.sellerId === s.userClubId);

function post(s: GameState, clubId: string, m: Pick<InboxMessage, 'subject' | 'body'> & { choice?: InboxMessage['choice']; playerId?: string }) {
  asClub(s, clubId, () => {
    s.inbox.unshift({ id: `m${s.nextId++}`, date: formatDate(todayOf(s)), unread: true, category: 'transfers', from: 'Director of football', role: 'Between managers', ...m });
    if (s.inbox.length > 80) s.inbox.length = 80;
  });
}

/** Makes an offer to the other manager. Returns an error, or null. */
export function offerToManager(s: GameState, playerId: string, kind: 'transfer' | 'loan', fee: number, swapPlayerId?: string): string | null {
  const p = s.players[playerId];
  if (!p || !otherManagersPlayer(s, playerId)) return 'That player is not the other manager’s.';
  if (!windowOpen(s)) return 'Deals can only be made while your transfer window is open.';
  { const b = signingBlocked(s, p.age); if (b) return b; }
  if (fee < 0) return 'Choose an amount.';
  if (fee > s.clubs[s.userClubId].transferBudget) return 'That is more than your transfer budget.';
  if (swapPlayerId && s.players[swapPlayerId]?.clubId !== s.userClubId) return 'Both players must be at the club.';
  const list = (s.managerOffers ??= []);
  if (list.some((o) => o.playerId === playerId && o.buyerId === s.userClubId && (o.status === 'open' || o.status === 'countered'))) return 'You already have an offer waiting for him.';
  const o: ManagerOffer = { id: `mo${s.nextId++}`, kind, playerId, buyerId: s.userClubId, sellerId: p.clubId, fee, swapPlayerId, status: 'open' };
  list.push(o);
  const swap = swapPlayerId ? s.players[swapPlayerId] : undefined;
  post(s, o.sellerId, { playerId, subject: kind === 'loan' ? `${s.managerName} asks to borrow ${pName(p)}` : `${s.managerName} bids ${m1(fee)} for ${pName(p)}`,
    body: [kind === 'loan' ? `${s.managerName} (${s.clubs[o.buyerId].name}) would like ${pName(p)} on loan until the end of the season, for a fee of ${m1(fee)}.`
      : `${s.managerName} (${s.clubs[o.buyerId].name}) offers ${m1(fee)} for ${pName(p)}${swap ? `, with ${swap.name} coming the other way` : ''}.`],
    choice: { kind: 'deal', question: o.id, options: [`Accept (${m1(fee)})`, 'Reject', `Ask for ${m1(Math.round(fee * 1.25))}`] } });
  return null;
}

/** An answer to a deal question (from media.ts answer()), by the manager whose turn it is. */
export function answerDeal(s: GameState, question: string, option: number): string {
  const [id, step] = question.split(':');
  const o = s.managerOffers?.find((x) => x.id === id);
  if (!o) return '';
  const p = s.players[o.playerId];
  if (step === 'counter') { // the buyer, after a higher asking price
    if (option === 0) return complete(s, o);
    o.status = 'withdrawn';
    post(s, o.sellerId, { subject: `${managerOf(s, o.buyerId)} walks away`, body: [`No deal for ${p?.name}: ${managerOf(s, o.buyerId)} won't pay ${m1(o.fee)}.`] });
    return 'You walk away.';
  }
  if (option === 0) return complete(s, o);
  if (option === 1) {
    o.status = 'rejected';
    post(s, o.buyerId, { subject: `${managerOf(s, o.sellerId)} rejects your offer`, body: [`${managerOf(s, o.sellerId)} won't let ${p?.name} go.`] });
    return 'Offer rejected.';
  }
  o.status = 'countered'; o.fee = Math.round(o.fee * 1.25);
  post(s, o.buyerId, { playerId: o.playerId, subject: `${managerOf(s, o.sellerId)} wants ${m1(o.fee)} for ${p?.name}`, body: [`${managerOf(s, o.sellerId)} would do the deal for ${m1(o.fee)}.`],
    choice: { kind: 'deal', question: `${o.id}:counter`, options: [`Pay ${m1(o.fee)}`, 'Walk away'] } });
  return `You ask for ${m1(o.fee)}.`;
}

/** Puts an agreed deal through (if it still can). Returns the outcome line. */
function complete(s: GameState, o: ManagerOffer): string {
  const p = s.players[o.playerId];
  const fail = (why: string) => { o.status = 'failed'; o.note = why; post(s, o.buyerId, { subject: `The deal for ${p?.name ?? 'the player'} falls through`, body: [why] }); post(s, o.sellerId, { subject: `The deal for ${p?.name ?? 'the player'} falls through`, body: [why] }); return why; };
  if (!p || p.clubId !== o.sellerId || p.loan) return fail('He is no longer available.');
  const ok = asClub(s, o.buyerId, () => (signingBlocked(s, p.age) ?? (!windowOpen(s) ? 'The buyer’s transfer window has closed.' : o.fee > s.clubs[o.buyerId].transferBudget ? 'The buyer can no longer afford it.' : null)));
  if (ok) return fail(ok);
  o.status = 'accepted';
  const seller = s.clubs[o.sellerId], buyer = s.clubs[o.buyerId];
  // the selling manager's side: his money and squad
  asClub(s, o.sellerId, () => {
    s.lineup = s.lineup.filter((id) => id !== p.id);
    s.transferListed = s.transferListed.filter((id) => id !== p.id);
    if (s.ledger) s.ledger.income.sales += o.fee;
  });
  // the buying manager's side: the deal itself
  asClub(s, o.buyerId, () => {
    if (o.kind === 'transfer') {
      completeTransfer(s, p, { fee: o.fee, upfront: 100, months: 0, appearanceFee: 0, goalBonus: 0, sellOn: 0, wage: Math.max(p.wage, wageDemand(s, p)), years: 3, signingBonus: 0, releaseClause: 0, agentFee: 0, role: expectedRole(s, p), contractType: 'full-time', swapPlayerId: o.swapPlayerId });
    } else {
      buyer.balance -= o.fee; buyer.transferBudget -= o.fee; seller.balance += o.fee;
      if (s.ledger) s.ledger.expenses.transfers += o.fee;
      takeOnLoan(s, p);
    }
  });
  const what = o.kind === 'loan' ? `on loan (${m1(o.fee)})` : `for ${m1(o.fee)}`;
  post(s, o.buyerId, { playerId: p.id, subject: `Deal done: ${pName(p)} joins ${o.kind === 'loan' ? 'on loan' : 'us'}`, body: [`${managerOf(s, o.sellerId)} has agreed: ${pName(p)} joins ${buyer.name} ${what}.`] });
  post(s, o.sellerId, { subject: `${pName(p)} leaves for ${buyer.name}`, body: [`${pName(p)} joins ${buyer.name} ${what}.`] });
  return 'Deal agreed.';
}
