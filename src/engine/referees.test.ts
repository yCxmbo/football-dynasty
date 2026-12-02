import { describe, expect, it } from 'vitest';
import { builtinWorld } from './builtin';
import { compInfo } from './competitions';
import { newGame } from './game';
import { squadOf } from './index';
import { createLive, foulDiscipline, runToEnd } from './live';
import { pickLineup } from './match';
import { refereeFor, refereesOf, strictnessFor } from './referees';
import { REAL_REFEREES } from '../data/real/referees';
import { realWorld } from '../data/real';

describe('referees', () => {
  it('a league or cup game has a referee from its country; a continental tie one from a third country', () => {
    const s = newGame({ seed: 4, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
    let n = 0;
    for (const f of s.fixtures.slice(0, 3000)) {
      const r = refereeFor(s, f)!;
      const c = compInfo(s, f.comp);
      if (c.kind === 'continental') { expect(r.country).not.toBe(s.clubs[f.homeId].country); expect(r.country).not.toBe(s.clubs[f.awayId].country); }
      else if (c.country) expect(r.country).toBe(c.country);
      n++;
    }
    expect(n).toBeGreaterThan(1000);
    // the real database's referees are used where listed; same fixture, same referee
    expect(REAL_REFEREES.some((x) => x.name === refereeFor(s, s.fixtures.find((f) => f.comp === 'eng1')!)!.name)).toBe(true);
    expect(refereeFor(s, s.fixtures[0])).toEqual(refereeFor(s, s.fixtures[0]));
  });

  it('strictness is mild and averages 1, and generated panels fill countries without a list', () => {
    const all = REAL_REFEREES.map(strictnessFor);
    expect(Math.min(...all)).toBeGreaterThanOrEqual(0.88);
    expect(Math.max(...all)).toBeLessThanOrEqual(1.12);
    expect(Math.abs(all.reduce((a, b) => a + b, 0) / all.length - 1)).toBeLessThan(0.02);
    const w = builtinWorld();
    const s = newGame({ seed: 4, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    expect(refereesOf(s, 'eng')).toHaveLength(12);
    expect(strictnessFor({ name: 'X', country: 'eng', strictness: 1.2 })).toBe(1.2);
  });

  it('a strict referee books more players than a lenient one', () => {
    const w = builtinWorld();
    const s = newGame({ seed: 4, userClubId: w.clubs.find((c) => c.league === 'eng1')!.id, managerName: 'T', currency: 'EUR', world: w, source: 'builtin' });
    const clubs = Object.values(s.clubs).filter((c) => c.league === 'eng1');
    const side = (id: string) => { const sq = squadOf(s, id); const xi = pickLineup(sq, '4-3-3').map((x) => s.players[x]); return { xi, bench: sq.filter((p) => !xi.includes(p)).slice(0, 7), formation: '4-3-3' as const, name: s.clubs[id].name }; };
    const cards = (strictness: number) => {
      let n = 0;
      for (let i = 0; i < 120; i++) { const lm = createLive(1000 + i, side(clubs[i % 10].id), side(clubs[10 + (i % 8)].id), 'Ground', { referee: { name: 'R', strictness } }); runToEnd(lm); for (const [si, key] of (['home', 'away'] as const).entries()) expect(lm.events.filter((e) => e.side === key && (e.type === 'yellow' || e.type === 'red')).length).toBeLessThanOrEqual(lm.stats.fouls[si]); n += lm.events.filter((e) => e.type === 'yellow' || e.type === 'red').length; }
      return n;
    };
    expect(cards(1.12)).toBeGreaterThan(cards(0.88) * 1.1);
  }, 60_000);
});

describe('disciplinary outcomes per foul', () => {
  it('preserves the neutral baseline card probabilities', () => {
    const d = foulDiscipline(1, 1, false);
    expect(d.yellow * 11).toBeCloseTo(1.7);
    expect(d.red * 11).toBeCloseTo(0.025);
    expect(d.secondYellow).toBeCloseTo(0.3);
  });
  it('strict referees increase all disciplinary probabilities', () => {
    const strict = foulDiscipline(1.12, 1, false), lenient = foulDiscipline(0.88, 1, false);
    expect(strict.yellow).toBeGreaterThan(lenient.yellow);
    expect(strict.red).toBeGreaterThan(lenient.red);
    expect(strict.secondYellow).toBeGreaterThan(lenient.secondYellow);
  });
  it('higher foul intensity increases card probabilities', () => {
    const hard = foulDiscipline(1, 1.5, false), calm = foulDiscipline(1, 0.8, false);
    expect(hard.yellow).toBeGreaterThan(calm.yellow);
    expect(hard.red).toBeGreaterThan(calm.red);
  });
});
