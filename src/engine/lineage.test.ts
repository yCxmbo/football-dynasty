import { describe, expect, it } from 'vitest';
import { newGame, playMatchday, startNewSeason, totalMatchdays } from './game';
import { formerProCandidates, kinPool, pickKin, applyKin, prosIntoManagement, rememberRetiree, kinLine } from './lineage';
import { makeCandidates } from './youth';
import { refreshPool, staffWage, hire } from './staff';
import { fansOf } from './fans';
import { createRng } from './rng';
import { makePlayer } from './world';

const veteran = (s: ReturnType<typeof newGame>, clubId: string) => {
  const p = Object.values(s.players).find((x) => x.clubId === clubId && x.squad === 'First team')!;
  p.career = [{ season: '2024/25', club: s.clubs[clubId].name, apps: 320, goals: 40, rating: 7 }];
  p.attributes.Leadership = 17; p.attributes.Decisions = 16;
  return p;
};

describe('former pros and football families', () => {
  it('notable retirees are remembered and come back as staff candidates and managers', () => {
    const s = newGame({ seed: 7, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const other = Object.values(s.clubs).find((c) => c.id !== 'ash' && c.league === s.clubs.ash.league)!;
    const p = veteran(s, other.id);
    rememberRetiree(s, p);
    const minor = Object.values(s.players).find((x) => x.clubId === other.id && x.squad === 'U18')!;
    rememberRetiree(s, minor);
    expect(s.formerPros!.map((f) => f.name)).toEqual([p.name]);
    expect(s.formerPros![0].club).toBe(other.name);
    expect(formerProCandidates(s, staffWage, createRng(1)).length).toBe(0); // not in the year he retired
    s.year++;
    const c = formerProCandidates(s, staffWage, createRng(1));
    expect(c[0].formerPro).toBe(other.name);
    refreshPool(s, createRng(2));
    expect(s.staffPool!.some((m) => m.name === p.name)).toBe(true);
    // a former pro of your derby rival upsets the fans
    const cand = s.staffPool!.find((m) => m.name === p.name)!;
    cand.rival = true; s.clubs.ash.balance = 1e9;
    const mood = fansOf(s).mood;
    expect(hire(s, cand.id)).toBeNull();
    expect(fansOf(s).mood).toBeLessThan(mood);
    // into management, a few seasons on
    s.year += 3;
    const appointed: string[] = [];
    for (let i = 0; i < 200 && !appointed.length; i++) prosIntoManagement(s, createRng(i), (f) => appointed.push(f.name));
    expect(appointed).toEqual([p.name]);
    expect(s.formerPros![0].managing).toBe(true);
  });
  it('youngsters can be a former pro\'s son or a player\'s younger brother', () => {
    const s = newGame({ seed: 7, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const other = Object.values(s.clubs).find((c) => c.id !== 'ash')!;
    const dad = veteran(s, other.id);
    rememberRetiree(s, dad);
    s.year += 10;
    const pool = kinPool(s);
    let son, brother;
    for (let i = 0; i < 400 && !(son && brother); i++) {
      const rng = createRng(i);
      const k = pickKin(s, rng, pool, dad.nationality);
      if (!k) continue;
      const p = makePlayer(rng, { id: `t${i}`, clubId: 'ash', pos: k.pos ?? 'CM', ca: 50, pa: 120, age: 16, squad: 'U18', number: 0, year: s.year, reputation: 60, nationality: k.nationality });
      applyKin(rng, p, k);
      if (k.kin.relation === 'son') son ??= p; else brother ??= p;
    }
    expect(son).toBeTruthy();
    expect(son!.name.split(' ').slice(1).join(' ')).toBe(dad.name.split(' ').slice(1).join(' '));
    expect(son!.name).not.toBe(dad.name);
    expect(son!.nationality).toBe(dad.nationality);
    expect(kinLine(son!)).toMatch(/is the son of/);
    expect(brother).toBeTruthy();
    expect(brother!.kin!.id && s.players[brother!.kin!.id]).toBeTruthy();
    expect(brother!.name.split(' ').slice(1).join(' ')).toBe(s.players[brother!.kin!.id!].name.split(' ').slice(1).join(' '));
    // your intake mentions family
    let found = false;
    for (let y = 0; y < 30 && !found; y++) { s.year++; const intake = makeCandidates(s, 0); found = intake.candidates.some((p) => p.kin) && intake.comments.some((c) => /son of|brother of/.test(c)); }
    expect(found).toBe(true);
  });
  it('a played season remembers its notable retirees', () => {
    const s = newGame({ seed: 12, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const W = totalMatchdays(s);
    for (let i = 0; i < W; i++) playMatchday(s);
    for (const p of Object.values(s.players).filter((x) => x.squad === 'First team').slice(0, 30)) { p.age = 36; p.career.push({ season: '2020/21', club: 'X', apps: 300, goals: 3 }); }
    startNewSeason(s);
    expect((s.formerPros ?? []).length).toBeGreaterThanOrEqual(25);
  }, 120000);
});
