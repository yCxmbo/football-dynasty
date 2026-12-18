import { expect, it } from 'vitest';
import { pendingCollectiveComplaint, respondToCollectiveComplaint } from './collective-complaints';
import { progressManagerUnrest } from './manager-support';
import { playerTrust } from './player-trust';
import { swapTo } from './humans';
import type { GameState, Player } from './types';

const DATE = '2026-08-03';
function sample(): GameState {
  const players = Object.fromEntries(Array.from({length:10},(_,i) => [String(i), {
    id: String(i), name: 'Player '+i, clubId: 'club', squad: 'First team', age: 27,
    captain: i === 0, attributes: { Leadership: i === 1 ? 18 : 10 },
    hidden: { professionalism: i === 1 ? 16 : i === 2 ? 5 : 11, loyalty: 10 },
    dailyDissatisfaction: { score: 80, date: DATE },
  } as unknown as Player]));
  const g = { players, userClubId: 'club', managerName: 'A', today: DATE, experimentalIndependentRollover: true,
    playerTrust: Object.fromEntries(['1','2','3'].map(id => [id,{score: 20, updatedOn: DATE}]))
  } as unknown as GameState;
  g.playerTrust!['0'] = { score: 80, updatedOn: DATE };
  // A sufficiently large opposed group, led by a senior player.
  g.playerTrust!['4'] = { score: 20, updatedOn: DATE };
  return g;
}
function alert(g: GameState) {
  for (const d of ['2026-08-01','2026-08-02',DATE]) progressManagerUnrest(g,d);
}

it('opens a complaint after sustained opposition with a deterministic representative', () => {
  const g = sample();
  expect(pendingCollectiveComplaint(g)).toBeUndefined();
  alert(g);
  expect(pendingCollectiveComplaint(g)?.representative.id).toBe('1');
  expect(pendingCollectiveComplaint(g)?.members.length).toBe(4);
  expect(pendingCollectiveComplaint(g)?.captain?.id).toBe('0');
  g.players['1'].clubId = 'away';
  expect(pendingCollectiveComplaint(g)?.representative.id).toBe('2');
});

it('listening raises trust but leaves dissatisfaction unchanged and cannot be repeated after reload', () => {
  let g = sample(); alert(g);
  expect(respondToCollectiveComplaint(g,'2026-08-02','listen')).toBe(false);
  expect(respondToCollectiveComplaint(g,DATE,'listen')).toBe(true);
  expect(playerTrust(g,'1')).toBeGreaterThan(20);
  expect(g.players['1'].dailyDissatisfaction?.score).toBe(80);
  expect(playerTrust(g,'0')).toBe(80);
  expect(g.lastComplaintResponse?.improved).toBe(4);
  g = JSON.parse(JSON.stringify(g)) as GameState;
  expect(respondToCollectiveComplaint(g,DATE,'listen')).toBe(false);
  expect(pendingCollectiveComplaint(g)).toBeUndefined();
});

it('explaining decisions may improve or worsen trust according to professionalism', () => {
  const g = sample(); alert(g);
  expect(respondToCollectiveComplaint(g,DATE,'explain')).toBe(true);
  expect(playerTrust(g,'1')).toBe(25);
  expect(playerTrust(g,'2')).toBe(16);
  expect(g.lastComplaintResponse?.worsened).toBe(1);
});

it('requires a supportive captain and reflects mutual friendship', () => {
  const g = sample(); alert(g);
  g.playerTrust!['0'].score = 50;
  expect(respondToCollectiveComplaint(g,DATE,'captain')).toBe(false);
  g.playerTrust!['0'].score = 80;
  g.players['0'].teammateBonds = { clubId:'club', date:DATE, scores:{'1':80} };
  g.players['1'].teammateBonds = { clubId:'club', date:DATE, scores:{'0':80} };
  expect(respondToCollectiveComplaint(g,DATE,'captain')).toBe(true);
  expect(playerTrust(g,'1')).toBeGreaterThan(playerTrust(g,'2'));
  expect(g.lastComplaintResponse?.captainId).toBe('0');
});

it('requires current unrest and isolates the response in hot-seat contexts', () => {
  const g = sample(); alert(g);
  g.experimentalIndependentRollover = false;
  expect(respondToCollectiveComplaint(g,DATE,'listen')).toBe(false);
  g.experimentalIndependentRollover = true;
  expect(respondToCollectiveComplaint(g,DATE,'listen')).toBe(true);
  g.hotSeat = { active:0, done:[], humans:[{clubId:'club',managerName:'A'},{clubId:'away',managerName:'B',ctx:{userClubId:'away',managerName:'B'}}] };
  swapTo(g,1);
  expect(g.lastComplaintResponse).toBeUndefined();
  swapTo(g,0);
  expect(g.lastComplaintResponse?.response).toBe('listen');
});
