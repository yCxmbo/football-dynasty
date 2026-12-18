import { expect, it } from 'vitest';
import { currentContractRequest, declineContractRequest, progressContractRequest, settleContractRequest } from './contract-requests';
import { playerTrust } from './player-trust';
import type { GameState, Player } from './types';

const DATE = '2026-08-15';
function sample() {
  const p = {id:'p',clubId:'club',squad:'First team',age:30,contractEnd:2026,wage:1000,
    hidden:{ambition:16},dailyDissatisfaction:{score:40,date:DATE},
    careerAmbition:{clubId:'club',kind:'contract-security',target:2027,startedOn:'2026-08-01',reviewedOn:'2026-08-01',assessedOn:DATE,status:'unmet'}
  } as unknown as Player;
  const s = {experimentalIndependentRollover:true,userClubId:'club',today:DATE,players:{p},transferListed:[],inbox:[]} as unknown as GameState;
  return {s,p};
}
const quote = () => 1500;
it('opens one contract-security request after fourteen days, with a fixed deadline', () => {
  const {s,p}=sample();
  expect(progressContractRequest(s,p,'2026-08-14',()=>1000,true)).toBeUndefined();
  expect(progressContractRequest(s,p,DATE,quote,true)).toBe('opened');
  expect(p.contractRequest?.kind).toBe('security');
  expect(p.contractRequest?.target).toBe(2027);
  expect(p.contractRequest?.dueOn).toBe('2026-09-12');
  const before=JSON.stringify(p.contractRequest);
  expect(progressContractRequest(s,p,'2026-08-16',()=>2000,true)).toBeUndefined();
  expect(JSON.stringify(p.contractRequest)).toBe(before);
});
it('requires actual improved terms and rewards fulfillment only once', () => {
  const {s,p}=sample();
  progressContractRequest(s,p,DATE,quote,true);
  expect(settleContractRequest(s,p,DATE)).toBe(false);
  p.contractEnd=2027;
  expect(settleContractRequest(s,p,DATE)).toBe(true);
  expect(p.contractRequest?.status).toBe('fulfilled');
  expect(playerTrust(s,p.id)).toBe(55);
  expect(p.dailyDissatisfaction?.score).toBe(35);
  expect(settleContractRequest(s,p,DATE)).toBe(false);
  expect(progressContractRequest(s,p,'2026-08-25',quote,true)).toBeUndefined();
});
it('opens a pay request only for a sufficiently underpaid ambitious player', () => {
  const {s,p}=sample();
  p.contractEnd=2029;
  expect(progressContractRequest(s,p,DATE,()=>1249,true)).toBeUndefined();
  expect(progressContractRequest(s,p,DATE,quote,true)).toBe('opened');
  expect(p.contractRequest?.kind).toBe('wage');
  p.wage=1499;
  expect(settleContractRequest(s,p,DATE)).toBe(false);
  p.wage=1500;
  expect(settleContractRequest(s,p,DATE)).toBe(true);
});
it('persists deadlines and penalties through serialization, with a cooldown', () => {
  const {s,p}=sample();
  progressContractRequest(s,p,DATE,quote,true);
  const loaded=JSON.parse(JSON.stringify(s)) as GameState, player=loaded.players.p;
  expect(progressContractRequest(loaded,player,'2026-09-12',quote,true)).toBeUndefined();
  expect(progressContractRequest(loaded,player,'2026-09-13',quote,true)).toBe('expired');
  expect(playerTrust(loaded,'p')).toBe(44);
  expect(progressContractRequest(loaded,player,'2026-09-13',quote,true)).toBeUndefined();
  expect(progressContractRequest(loaded,player,'2026-11-11',quote,true)).toBeUndefined();
  expect(progressContractRequest(loaded,player,'2026-11-12',quote,true)).toBe('opened');
});
it('validates decline identity and rejects unavailable players or standard careers', () => {
  const {s,p}=sample();
  progressContractRequest(s,p,DATE,quote,true);
  expect(declineContractRequest(s,p.id,'2026-08-14')).toBe(false);
  expect(declineContractRequest(s,p.id,DATE)).toBe(true);
  expect(playerTrust(s,p.id)).toBe(46);
  expect(declineContractRequest(s,p.id,DATE)).toBe(false);
  p.clubId='away';
  expect(currentContractRequest(s,p)).toBeUndefined();
  expect(progressContractRequest(s,p,DATE,quote,true)).toBeUndefined();
  p.clubId='club'; s.experimentalIndependentRollover=false;
  expect(progressContractRequest(s,p,DATE,quote,true)).toBeUndefined();
});
