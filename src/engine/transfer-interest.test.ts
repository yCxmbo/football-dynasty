import { expect, it } from 'vitest';
import { currentTransferInterest, noticeTransferInterest, rejectTransferInterest } from './transfer-interest';
import { playerTrust } from './player-trust';
import type { Bid, GameState, Player } from './types';

const DATE = '2026-08-01';
function fixture(ambition=20,loyalty=1) {
  const p = {id:'p',clubId:'home',squad:'First team',hidden:{ambition,loyalty},morale:'normal',joined:2026,
    dailyDissatisfaction:{score:40,date:DATE}} as unknown as Player;
  const bid: Bid = {id:'bid',playerId:'p',fromClubId:'big',fee:1_000_000,status:'open'};
  const s = {experimentalIndependentRollover:true,userClubId:'home',today:DATE,year:2026,players:{p},bids:[bid],transferListed:[],
    clubs:{home:{id:'home',league:'l',reputation:60},big:{id:'big',reputation:75}}} as unknown as GameState;
  return {s,p,bid};
}
it('responds to real step-up bids depending on personality, without initial pressure', () => {
  const {s,p,bid}=fixture();
  expect(noticeTransferInterest(s,p,{...bid})).toBe(false);
  expect(noticeTransferInterest(s,p,bid)).toBe(true);
  expect(currentTransferInterest(s,p)?.buyerId).toBe('big');
  expect(p.dailyDissatisfaction?.score).toBe(40);
  expect(noticeTransferInterest(s,p,bid)).toBe(false);
  const loyal=fixture(3,20);
  expect(noticeTransferInterest(loyal.s,loyal.p,loyal.bid)).toBe(false);
  const lateral=fixture();
  lateral.s.clubs.big.reputation=65;
  expect(noticeTransferInterest(lateral.s,lateral.p,lateral.bid)).toBe(false);
});
it('applies one capped reaction only for explicit rejection of the tracked offer', () => {
  const {s,p,bid}=fixture();
  noticeTransferInterest(s,p,bid);
  const rival: Bid = {...bid,id:'other'};
  s.bids.push(rival);
  expect(rejectTransferInterest(s,p,rival)).toBe(false);
  expect(rejectTransferInterest(s,p,bid)).toBe(true);
  expect(p.dailyDissatisfaction?.score).toBe(48);
  expect(playerTrust(s,p.id)).toBe(48);
  expect(rejectTransferInterest(s,p,bid)).toBe(false);
  bid.status='rejected';
  expect(currentTransferInterest(s,p)?.rejectedOn).toBe(DATE);
  expect(noticeTransferInterest(s,p,rival,'2026-08-28')).toBe(false);
  expect(currentTransferInterest(s,p,'2026-08-29')).toBeUndefined();
  expect(noticeTransferInterest(s,p,rival,'2026-08-29')).toBe(true);
});
it('survives save/load and ignores expired offers, acceptances and movement away', () => {
  const {s,p,bid}=fixture();
  noticeTransferInterest(s,p,bid);
  const restored=JSON.parse(JSON.stringify(s)) as GameState;
  expect(currentTransferInterest(restored,restored.players.p)?.bidId).toBe(bid.id);
  bid.status='expired';
  expect(currentTransferInterest(s,p)).toBeUndefined();
  expect(rejectTransferInterest(s,p,bid)).toBe(false);
  bid.status='accepted';
  expect(currentTransferInterest(s,p)).toBeUndefined();
  expect(p.dailyDissatisfaction?.score).toBe(40);
  p.clubId='big';
  expect(currentTransferInterest(s,p)).toBeUndefined();
});
it('ignores standard careers, listed players, loans and pre-contracts', () => {
  const {s,p,bid}=fixture();
  s.experimentalIndependentRollover=false;
  expect(noticeTransferInterest(s,p,bid)).toBe(false);
  s.experimentalIndependentRollover=true;
  s.transferListed.push(p.id);
  expect(noticeTransferInterest(s,p,bid)).toBe(false);
  s.transferListed=[];
  p.preContract='big';
  expect(noticeTransferInterest(s,p,bid)).toBe(false);
});
it('caps dissatisfaction when already severely unhappy', () => {
  const {s,p,bid}=fixture();
  p.dailyDissatisfaction!.score=98;
  expect(noticeTransferInterest(s,p,bid)).toBe(true);
  expect(rejectTransferInterest(s,p,bid)).toBe(true);
  expect(p.dailyDissatisfaction?.score).toBe(100);
});
