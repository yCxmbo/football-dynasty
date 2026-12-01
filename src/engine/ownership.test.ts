import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { applyOwner, impatience, ownerOf, seekInvestor, takeOver, worldTakeovers, OWNERS } from './ownership';
import { askBoard, maybeTakeover, visionOf } from './vision';
import { seasonVerdict } from './career';
import { createRng } from './rng';
import { realWorld } from '../data/real';

describe('ownership', () => {
  it('real clubs with well-known models get theirs; working an owner out stores nothing', () => {
    const s = newGame({ seed: 3, userClubId: 'eng-arsenal', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    expect(ownerOf(s, 'eng-mancity').kind).toBe('state');
    expect(ownerOf(s, 'esp-realmadrid').kind).toBe('members');
    expect(ownerOf(s, 'eng-brighton').kind).toBe('trading');
    expect(s.owners).toBeUndefined();
    // most German clubs are members' clubs
    const ger = Object.values(s.clubs).filter((c) => c.country === 'ger' && c.league);
    expect(ger.filter((c) => ownerOf(s, c.id).kind === 'members').length / ger.length).toBeGreaterThan(0.5);
  });
  it('owners shape budgets, patience and the vision; takeovers and investors change them', () => {
    const s = newGame({ seed: 3, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const c = s.clubs.ash;
    const rng = createRng(1);
    takeOver(s, 'ash', 'state', rng);
    expect(ownerOf(s, 'ash').kind).toBe('state');
    c.transferBudget = 10_000_000; c.wageBudget = 100_000;
    const bal = c.balance;
    applyOwner(s, 'ash');
    expect(c.balance).toBe(bal + OWNERS.state.injection * c.reputation);
    expect(c.transferBudget).toBeGreaterThan(18_000_000);
    expect(impatience(s, 'ash')).toBeGreaterThan(0);
    // a trading club reinvests most of its sales
    takeOver(s, 'ash', 'trading', rng);
    c.transferBudget = 10_000_000;
    applyOwner(s, 'ash', 20_000_000);
    expect(c.transferBudget).toBe(6_000_000 + 16_000_000);
    // a patient members' club keeps you where a state-backed one would sack you
    takeOver(s, 'ash', 'members', rng);
    s.career!.trust = 40;
    const verdict = (kind: 'members' | 'state') => { takeOver(s, 'ash', kind, rng); s.career!.trust = 40; return seasonVerdict(s, { pos: 10, text: '' }, { pos: 16, champion: false, promoted: false, relegated: false, trophies: 0 }); };
    expect(verdict('state')).toBe(true);
    expect(verdict('members')).toBe(false);
    // members won't sell a stake; others take one investor, once
    expect(seekInvestor(s, 'ash').ok).toBe(false);
    takeOver(s, 'ash', 'local', rng);
    visionOf(s);
    const r = askBoard(s, 'investor', 70);
    expect(r.ok).toBe(true);
    expect(ownerOf(s, 'ash').investor).toBe(s.year);
    expect(seekInvestor(s, 'ash').ok).toBe(false);
  });
  it('your takeover news matches the new owners, and computer-run clubs change hands now and then', () => {
    const s = newGame({ seed: 3, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const lines = maybeTakeover(s, createRng(2), 'ambitious')!;
    expect(['benefactor', 'state']).toContain(ownerOf(s, 'ash').kind);
    expect(lines[0]).toMatch(/taken over by/);
    let n = 0;
    for (let i = 0; i < 30; i++) n += worldTakeovers(s, createRng(100 + i), (id) => id === 'ash').length;
    expect(n).toBeGreaterThan(0);
    expect(ownerOf(s, 'ash').kind).not.toBe('members');
    expect(Object.keys(s.owners!).length).toBeGreaterThan(1);
  });
});
