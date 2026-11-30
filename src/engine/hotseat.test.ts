import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { addManager, newGame, playMatchday, seasonOver, startNewSeason } from './game';
import { endTurn, hotSeat, isHuman, newTurns, stoppedFor, swapTo, USER_KEYS } from './humans';
import { DEFAULT_PREFS } from './prefs';
import { runJob } from '../sim/jobs';
import { managerOf } from './managers';
import { heldByOther, jobOffers, takeJob } from './nationaljob';

const game = () => {
  const w = builtinWorld();
  const eng = w.clubs.filter((c) => c.league === 'eng1');
  const s = newGame({ seed: 21, userClubId: eng[0].id, managerName: 'Ann', currency: 'EUR', world: w, source: 'builtin' });
  addManager(s, eng[5].id, 'Ben');
  return { s, a: eng[0].id, b: eng[5].id };
};
const bOf = (s: ReturnType<typeof game>['s'], fn: () => void) => { swapTo(s, 1); try { fn(); } finally { swapTo(s, 0); } };

describe('two managers, one save', () => {
  it('swapping turns moves each manager’s own state in and out, exactly', () => {
    const { s, a, b } = game();
    const before = JSON.stringify(s);
    swapTo(s, 1);
    expect(s.userClubId).toBe(b);
    expect(s.managerName).toBe('Ben');
    expect(s.inbox.some((m) => m.subject.startsWith('Welcome to'))).toBe(true);
    swapTo(s, 0);
    expect(s.userClubId).toBe(a);
    expect(JSON.stringify(s)).toBe(before);
    // the personal fields include the obvious ones
    for (const k of ['inbox', 'ledger', 'career', 'tactics', 'lineup', 'bids', 'staff', 'training'] as const) expect(USER_KEYS).toContain(k);
  });

  it('turns: the first manager ends theirs, then the second; then a new day starts with the first', () => {
    const { s, b } = game();
    expect(endTurn(s)).toBe(false);
    expect(s.userClubId).toBe(b);
    expect(endTurn(s)).toBe(true);
    newTurns(s);
    expect(hotSeat(s)!.active).toBe(0);
    expect(hotSeat(s)!.done).toEqual([]);
  });

  it('each manager gets their own match reports; neither club is run by the computer', () => {
    const { s, a, b } = game();
    const bPlayers = Object.values(s.players).filter((p) => p.clubId === b).map((p) => p.id);
    for (let i = 0; i < 12; i++) playMatchday(s);
    const name = (id: string) => s.clubs[id].name;
    expect(s.inbox.some((m) => m.category === 'media' && m.body[0]?.includes(`: ${name(a)} `))).toBe(true);
    bOf(s, () => {
      expect(s.inbox.some((m) => m.category === 'media' && m.body[0]?.includes(`: ${name(b)} `))).toBe(true);
      expect(s.inbox.some((m) => m.body[0]?.includes(`: ${name(a)} beat`) || m.body[0]?.includes(`: ${name(a)} lost`) || m.body[0]?.includes(`: ${name(a)} drew`))).toBe(false);
      expect(s.manager.w + s.manager.d + s.manager.l).toBeGreaterThan(0);
    });
    expect(isHuman(s, b)).toBe(true);
    expect(managerOf(s, b)).toBeUndefined();
    // no computer club has bought one of the second manager's players
    expect(bPlayers.filter((id) => s.players[id] && s.players[id].clubId !== b && !s.players[id].loan)).toEqual([]);
  });

  it('a whole season plays out with two managers, and both get the new season’s briefing', () => {
    const { s, b } = game();
    for (let g = 0; g < 400 && !seasonOver(s); g++) playMatchday(s);
    expect(seasonOver(s)).toBe(true);
    expect(managerOf(s, b)).toBeUndefined();
    startNewSeason(s);
    expect(s.inbox.some((m) => m.subject.startsWith('New season'))).toBe(true);
    const intl = s.inbox.filter((m) => m.from === 'International desk').length;
    bOf(s, () => expect(s.inbox.filter((m) => m.from === 'International desk').length).toBe(intl));
    bOf(s, () => {
      expect(s.userClubId).toBe(b);
      expect(s.inbox.some((m) => m.subject.startsWith('New season'))).toBe(true);
      expect(s.lineup).toHaveLength(11);
      expect(s.reviews?.length ?? 0).toBeGreaterThan(0);
    });
    expect(s.history[b][0].isYou).toBe(true);
    expect(s.history[b][0].manager).toBe('Ben');
  }, 60000);

  it('a long sim stops for the second manager’s messages too, by their own rules', async () => {
    const { s } = game();
    s.prefs = { ...DEFAULT_PREFS, stop: Object.fromEntries(Object.keys(DEFAULT_PREFS.stop).map((k) => [k, false])) as typeof DEFAULT_PREFS.stop }; // the first manager never stops
    await runJob(s, { kind: 'ahead', until: 'season' }, () => {}, () => false);
    expect(seasonOver(s)).toBe(false);
    expect(stoppedFor(s)).toBe(1);
    bOf(s, () => { expect(s.simStop).toBeDefined(); expect(s.inbox.some((m) => m.id === s.simStop!.messageId)).toBe(true); });
  }, 60000);

  it('both managers hear the winter rumours', () => {
    const { s } = game();
    for (let g = 0; g < 400 && !seasonOver(s) && !s.inbox.some((m) => m.from === 'Transfer rumours'); g++) playMatchday(s);
    for (let g = 0; g < 3; g++) playMatchday(s);
    expect(s.inbox.some((m) => m.from === 'Transfer rumours')).toBe(true);
    bOf(s, () => expect(s.inbox.some((m) => m.from === 'Transfer rumours')).toBe(true));
  }, 60000);

  it('both managers can run a national team: own picks, own tournament verdict and record, never the same nation', () => {
    const w = builtinWorld();
    const eng = w.clubs.filter((c) => c.league === 'eng1');
    const s = newGame({ seed: 23, year: 2027, userClubId: eng[0].id, managerName: 'Ann', currency: 'EUR', world: w, source: 'builtin' }); // a Euro summer follows
    addManager(s, eng[5].id, 'Ben');
    takeJob(s, 'ENG');
    swapTo(s, 1);
    expect(heldByOther(s, 'ENG')).toBe(true);
    takeJob(s, 'ENG'); // refused: Ann has England
    expect(s.nationalJob).toBeUndefined();
    expect(jobOffers(s, ['ENG', 'FRA', 'GER']).some((o) => o.code === 'ENG')).toBe(false);
    takeJob(s, 'FRA');
    swapTo(s, 0);
    for (let g = 0; g < 400 && !seasonOver(s); g++) playMatchday(s);
    startNewSeason(s);
    const verdict = (x: typeof s) => x.inbox.find((m) => m.role === 'National team');
    expect(verdict(s)?.from).toBe('England FA');
    expect(s.nationalJob ? s.nationalJob.tournaments.length : 1).toBe(1);
    bOf(s, () => {
      expect(verdict(s)?.from).toBe('France FA');
      if (s.nationalJob) expect(s.nationalJob.tournaments[0].name).toMatch(/Euro|European/);
    });
  }, 90000);
});
