import { describe, expect, it } from 'vitest';
import { newGame } from './game';
import { realWorld } from '../data/real';
import { escPlaces, needsPermit, notePermit, permitPoints, permitVerdict, PASS_MARK } from './workpermit';
import { makeOffer } from './transfers';
import { findTarget, marketPool } from './market';
import { createRng } from './rng';

const real = () => newGame({ seed: 5, userClubId: 'eng-brentford', managerName: 'T', currency: 'GBP', world: realWorld(), source: 'real' });

describe('work permits', () => {
  it('only English clubs signing players from outside the UK and Ireland need one', () => {
    const s = real();
    const ps = Object.values(s.players);
    const scot = ps.find((p) => p.nationality === 'SCO' && p.clubId !== 'eng-brentford')!;
    const bra = ps.find((p) => p.nationality === 'BRA' && s.clubs[p.clubId]?.country === 'bra')!;
    expect(needsPermit(s, scot, 'eng-brentford')).toBe(false);
    expect(needsPermit(s, bra, 'eng-brentford')).toBe(true);
    expect(needsPermit(s, bra, 'esp-realmadrid')).toBe(false);
    // the fictional world has no work permits
    const f = newGame({ seed: 5, userClubId: 'ash', managerName: 'T', currency: 'EUR' });
    const foreign = Object.values(f.players).find((p) => !['ENG', 'WAL', 'SCO', 'NIR', 'IRL'].includes(p.nationality))!;
    expect(needsPermit(f, foreign, 'ash')).toBe(false);
  });
  it('regular internationals of strong nations pass; unknowns from weaker leagues need an ESC place, and those run out', () => {
    const s = real();
    const ps = Object.values(s.players);
    const star = ps.find((p) => p.nationality === 'BRA' && s.clubs[p.clubId]?.country === 'esp')!;
    star.intl = { caps: 60, goals: 10, titles: [] }; star.age = 27;
    expect(permitPoints(s, star).auto).toBe(true);
    expect(permitVerdict(s, star, 'eng-brentford')).toMatchObject({ needed: true, ok: true });
    const unknown = ps.find((p) => p.nationality === 'ARG' && s.clubs[p.clubId]?.league === 'arg2' && !(p.intl?.caps))!;
    unknown.career = []; unknown.current.apps = 0;
    expect(permitPoints(s, unknown).total).toBeLessThan(PASS_MARK);
    expect(permitVerdict(s, unknown, 'eng-brentford')).toMatchObject({ ok: true, esc: true });
    for (let i = 0; i < escPlaces(s, 'eng-brentford'); i++) notePermit(s, unknown, 'eng-brentford');
    const v = permitVerdict(s, unknown, 'eng-brentford');
    expect(v.ok).toBe(false);
    expect(v.reason).toMatch(/work permit/);
    // your offer is refused at once
    s.clubs['eng-brentford'].transferBudget = 1e9; s.clubs['eng-brentford'].wageBudget = 1e9;
    const r = makeOffer(s, unknown.id, { fee: 50e6, upfront: 100, wage: 500_000, years: 3, months: 12, role: 'Regular', contractType: 'full-time', signingBonus: 0, agentFee: 0, sellOn: 0, appearanceFee: 0, goalBonus: 0 } as never);
    expect(r.status).toBe('rejected');
    expect(r.message).toMatch(/work permit/);
    // a computer-run English club without places left won't target him either
    const buyer = 'eng-burnley';
    for (let i = 0; i < escPlaces(s, buyer); i++) notePermit(s, unknown, buyer);
    const t = findTarget(s, createRng(1), buyer, [unknown], 1e9);
    expect(t).toBeUndefined();
    // next season the places are back
    s.year++;
    expect(permitVerdict(s, unknown, 'eng-brentford').ok).toBe(true);
    expect(marketPool(s).length).toBeGreaterThan(0);
  });
});
