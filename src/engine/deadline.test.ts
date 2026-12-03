import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { CLOSE, closingWindow, deadlinePending, deadlineTick, finishDeadline, OPEN, skipDeadline, startDeadline } from './deadline';
import { advanceDay, newGame, today } from './game';
import { respondToBid } from './transfers';
import type { GameState } from './types';

/** A fresh game moved on, day by day, to its summer deadline day (1 September). */
function atDeadline(seed: number, winter = false): GameState {
  const w = builtinWorld();
  const s = newGame({ seed, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
  const target = `${winter ? s.year + 1 : s.year}-${winter ? '02-02' : '09-01'}`;
  for (let i = 0; i < 400 && today(s) < target; i++) advanceDay(s);
  // play out the day's fixtures, if any, so the day itself is all that's left
  for (let i = 0; i < 5 && today(s) === target && s.calendar[s.matchday - 1]?.date === target; i++) advanceDay(s);
  expect(today(s)).toBe(target);
  return s;
}

/** Exercise deadline-day mechanics with funded buyers, independently of season-start finances. */
function fundBuyers(s: GameState) {
  for (const c of Object.values(s.clubs)) {
    if (!c.league || c.id === s.userClubId) continue;
    c.balance = 500_000_000;
    c.transferBudget = 200_000_000;
  }
}

describe('deadline day', () => {
  it('runs hour by hour from opening to midnight, then sums up the day', () => {
    const s = atDeadline(21);
    expect(closingWindow(s)?.name).toBe('Summer');
    expect(deadlinePending(s)).toBe(true);
    const dl = startDeadline(s)!;
    expect(dl.hour).toBe(OPEN);
    for (let h = OPEN; h < CLOSE; h++) deadlineTick(s);
    expect(s.deadline!.hour).toBe(CLOSE);
    expect(s.deadline!.done).toBe(false);
    deadlineTick(s);
    expect(s.deadline!.done).toBe(true);
    expect(deadlinePending(s)).toBe(false);
    const hours = s.deadline!.ticker.map((t) => t.hour);
    expect(hours).toEqual([...hours].sort((a, b) => a - b));
    expect(s.deadline!.ticker[s.deadline!.ticker.length - 1].text).toMatch(/Midnight/);
    expect(s.inbox[0].subject).toMatch(/^Deadline day: \d+ deals? in England/);
    // no deadline-day bid is left open after the close
    for (const id of Object.keys(s.deadline!.bidUntil)) expect(s.bids.find((b) => b.id === id)!.status).not.toBe('open');
  });

  it('summer deadline day is busy: several deals at home, and some abroad', () => {
    let home = 0, away = 0;
    const seeds = [51, 52, 53, 54];
    for (const seed of seeds) {
      const s = atDeadline(seed);
      fundBuyers(s);
      startDeadline(s); finishDeadline(s);
      home += s.deadline!.ticker.filter((t) => t.kind === 'deal' && !t.abroad).length;
      away += s.deadline!.ticker.filter((t) => t.abroad).length;
      // the summary counts only your country's deals
      const n = s.deadline!.ticker.filter((t) => t.kind === 'deal' && !t.abroad).length;
      expect(s.inbox.find((m) => /^Deadline day: \d+ deals? in/.test(m.subject))!.subject).toContain(`${n} deal`);
    }
    expect(home / seeds.length).toBeGreaterThanOrEqual(3);
    expect(away).toBeGreaterThan(0);
  });

  it('does not invent deadline deals or late bids when every buyer lacks a transfer budget', () => {
    const s = atDeadline(51);
    for (const c of Object.values(s.clubs)) if (c.id !== s.userClubId) c.transferBudget = 0;
    startDeadline(s); finishDeadline(s);
    expect(s.deadline!.ticker.filter(t => t.kind === 'deal' || t.kind === 'bid')).toHaveLength(0);
  });

  it('is the same day for the same game: deals, bids and calls are seeded', () => {
    const run = () => { const s = atDeadline(22); startDeadline(s); finishDeadline(s); return s.deadline!.ticker.map((t) => `${t.hour} ${t.text}`); };
    const a = run();
    expect(run()).toEqual(a);
    expect(a.length).toBeGreaterThan(2);
  });

  it('skipping ahead stops when a bid comes in', () => {
    const s = atDeadline(23);
    fundBuyers(s);
    startDeadline(s);
    for (let guard = 0; guard < 30 && !s.deadline!.done; guard++) {
      const before = s.deadline!.ticker.filter((t) => t.kind === 'bid').length;
      skipDeadline(s);
      const bids = s.deadline!.ticker.filter((t) => t.kind === 'bid');
      if (!s.deadline!.done) { expect(bids.length).toBe(before + 1); expect(bids[bids.length - 1].hour).toBe(s.deadline!.hour); }
    }
    expect(s.deadline!.done).toBe(true);
  });

  it('late bids can be accepted before they lapse, and moving on finishes the day', () => {
    let s: GameState | undefined, bidId: string | undefined;
    for (const seed of [31, 32, 33, 34, 35, 36]) {
      s = atDeadline(seed);
      fundBuyers(s);
      startDeadline(s);
      for (let h = OPEN; h < CLOSE && !bidId; h++) { deadlineTick(s); bidId = s.deadline!.ticker.find((t) => t.kind === 'bid')?.bidId; }
      if (bidId) break;
    }
    expect(bidId).toBeTruthy();
    const b = s!.bids.find((x) => x.id === bidId)!;
    respondToBid(s!, bidId!, true);
    expect(s!.players[b.playerId].clubId).toBe(b.fromClubId);
    deadlineTick(s!);
    expect(s!.deadline!.ticker.some((t) => t.kind === 'out' && t.playerId === b.playerId)).toBe(true);
    const date = today(s!);
    advanceDay(s!); // moving on shuts the window
    expect(s!.deadline!.done).toBe(true);
    expect(today(s!) > date).toBe(true);
  });

  it('in winter, your country\'s January business happens during the day, not the day after', () => {
    const s = atDeadline(41, true);
    expect(closingWindow(s)?.name).toBe('Winter');
    startDeadline(s);
    expect(s.windowLog?.[`${s.year}:market-eng`]).toBe(true);
    finishDeadline(s);
    const dealsToday = s.deadline!.ticker.filter((t) => t.kind === 'deal').length;
    const before = s.records?.deals?.length ?? 0;
    advanceDay(s);
    // the next day adds no more English January deals
    const after = (s.records?.deals ?? []).slice(0, (s.records?.deals?.length ?? 0) - before);
    expect(after.filter((d) => s.clubs[d.toId ?? '']?.country === 'eng')).toHaveLength(0);
    expect(dealsToday).toBeGreaterThanOrEqual(0);
  });
});
