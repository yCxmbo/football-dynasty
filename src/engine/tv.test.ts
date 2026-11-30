import { describe, expect, it } from 'vitest';
import { realWorld } from '../data/real';
import { financeWeek } from './finance';
import { newGame, playMatchday } from './game';
import { squadOf } from './index';
import { pickTv, playedOn, tvAppeal, tvFee } from './tv';
import type { GameState } from './types';

const DAY = 86_400_000;
const game = () => newGame({ seed: 11, userClubId: 'eng-everton', managerName: 'T', currency: 'EUR', world: realWorld(), source: 'real' });
/** Today set to ten days before the first Saturday league round, then the picks made. */
function withPicks(s: GameState) {
  const slot = s.calendar.find((x) => x.day === 'Sat' && s.fixtures.some((f) => f.matchday === x.index && f.comp === 'eng1'))!;
  s.today = new Date(Date.parse(slot.date + 'T12:00:00Z') - 10 * DAY).toISOString().slice(0, 10);
  return { slot, picks: pickTv(s) };
}

describe('TV picks', () => {
  it('picks the most attractive games of a top-flight round, once, and moves them to the weekend TV slots', () => {
    const s = game();
    const { slot, picks } = withPicks(s);
    const eng = picks.filter((f) => f.comp === 'eng1');
    expect(eng).toHaveLength(4);
    const round = s.fixtures.filter((f) => f.matchday === slot.index && f.comp === 'eng1');
    const best = Math.min(...eng.map((f) => tvAppeal(s, f)));
    for (const f of round.filter((x) => !x.tv)) expect(tvAppeal(s, f)).toBeLessThanOrEqual(best);
    expect(eng.map((f) => f.tv!.day)).toEqual(['Sun', 'Sat', 'Mon', 'Sun']);
    expect(pickTv(s).filter((f) => f.comp === 'eng1')).toHaveLength(0); // once per round
    // lower divisions get one; the calendar date is unchanged, the day played moves
    expect(picks.filter((f) => f.comp === 'eng2').length).toBeLessThanOrEqual(1);
    const mon = eng.find((f) => f.tv!.day === 'Mon')!;
    expect(Date.parse(playedOn(mon)) - Date.parse(mon.date)).toBe(2 * DAY);
  });

  it('a derby gets a boost in appeal', () => {
    const s = game();
    const f = s.fixtures.find((x) => x.comp === 'eng1')!;
    const before = tvAppeal(s, f);
    s.world.rivalries = [...(s.world.rivalries ?? []), { a: f.homeId, b: f.awayId, name: 'Test derby' }];
    expect(tvAppeal(s, f)).toBeGreaterThan(before);
  });

  it('both clubs in a picked game earn the TV fee, once', () => {
    const s = game();
    const { slot, picks } = withPicks(s);
    const f = picks.find((x) => x.comp === 'eng1' && x.tv!.day !== 'Mon')!;
    s.matchday = slot.index;
    const without = structuredClone(s);
    for (const x of without.fixtures) delete x.tv;
    const run = (st: GameState) => { const b = st.clubs[f.awayId].balance; financeWeek(st, new Set(['eng1']), new Set(), {}); return st.clubs[f.awayId].balance - b; };
    expect(run(s) - run(without)).toBe(tvFee(s, f));
    expect(tvFee(s, f)).toBeGreaterThan(0);
  });

  it('a game moved to Monday means less rest before the next one', () => {
    const s = game();
    const { slot, picks } = withPicks(s);
    const mon = picks.find((x) => x.comp === 'eng1' && x.tv!.day === 'Mon')!;
    const sat = s.fixtures.find((x) => x.matchday === slot.index && x.comp === 'eng1' && !x.tv)!;
    // two reserves who won't play, alike in everything that sets recovery
    const reserve = (club: string) => squadOf(s, club).filter((p) => p.squad === 'First team').sort((a, b) => a.ability - b.ability)[0];
    const a = reserve(mon.homeId), b = reserve(sat.homeId);
    while (s.matchday < slot.index) playMatchday(s);
    for (const p of [a, b]) { p.condition = 30; p.age = 25; p.attributes['Natural Fitness'] = 12; p.injuredFor = 0; }
    playMatchday(s);
    expect(a.condition!).toBeLessThan(b.condition!);
  }, 120_000);
});
