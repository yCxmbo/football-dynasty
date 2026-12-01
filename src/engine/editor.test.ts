import { describe, expect, it } from 'vitest';
import { newGame, squadOf } from './game';
import { editCareer, editClub, editPlayer } from './editor';

describe('editor', () => {
  it('edits players (recomputing ability and value), clubs and your career, and marks the career', () => {
    const s = newGame({ seed: 7, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const p = squadOf(s, 'ash').find((x) => x.pos === 'ST')!;
    const before = p.ability, value = p.value;
    const all20 = Object.fromEntries(Object.keys(p.attributes).map((k) => [k, 20]));
    expect(editPlayer(s, p.id, { attributes: all20 })).toBeNull();
    expect(p.ability).toBeGreaterThan(before);
    expect(p.value).toBeGreaterThan(value);
    expect(p.potential).toBeGreaterThanOrEqual(p.ability);
    expect(s.edited).toBe(true);
    editPlayer(s, p.id, { age: 99 });
    expect(p.age).toBe(45);
    const other = Object.values(s.clubs).find((c) => c.id !== 'ash')!;
    editPlayer(s, p.id, { clubId: other.id });
    expect(p.clubId).toBe(other.id);
    expect(s.lineup).not.toContain(p.id);
    expect(editClub(s, 'ash', { reputation: 150, name: '' })).toMatch(/name/);
    expect(editClub(s, 'ash', { reputation: 150 })).toBeNull();
    expect(s.clubs.ash.reputation).toBe(99);
    expect(editCareer(s, { badge: 'Pro', attrs: { tactics: 25 } })).toBeNull();
    expect(s.managerProfile!.badge).toBe('Pro');
    expect(s.managerProfile!.attrs.tactics).toBe(20);
  });
  it('takes a Football Manager range code for potential: rolled inside the range, the same on the check and the save', () => {
    const s = newGame({ seed: 7, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const p = squadOf(s, 'ash').filter((x) => x.ability < 140).sort((a, b) => a.age - b.age)[0];
    const copy = structuredClone(s);
    expect(editPlayer(copy, p.id, { potential: -85 })).toBeNull();
    expect(editPlayer(s, p.id, { potential: -85 })).toBeNull();
    expect(p.potential).toBeGreaterThanOrEqual(140);
    expect(p.potential).toBeLessThanOrEqual(170);
    expect(copy.players[p.id].potential).toBe(p.potential);
    expect(editPlayer(s, p.id, { potential: -12 })).toMatch(/isn't a range code/);
    expect(editPlayer(s, p.id, { potential: -1 })).toBeNull();
    expect(p.potential).toBe(Math.max(p.ability, p.potential)); // never below his ability
  });
});
