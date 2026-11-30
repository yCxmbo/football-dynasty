/* TV picks. About twelve days ahead of each weekend's league round, the broadcaster picks its most attractive games:
   big clubs, derbies, and clubs close together near the top of the table. A picked game moves from the
   Saturday 15:00 slot to Saturday evening, Sunday or Monday night; each club playing in it earns a TV fee (a
   quarter of the league's weekly TV money). A Sunday or Monday game means a day or two less rest before the next
   match, and a Monday crowd is a little smaller. Top divisions have up to four picks a round, others one. */
import { derbyName } from './rivalries';
import { fixturesOf, leagueTableOf } from './competitions';
import type { Fixture, GameState } from './types';

export interface TvSlot { day: 'Sat' | 'Sun' | 'Mon'; time: string; /** Days after the Saturday. */ shift: number }
/** The slots in order of the picks: the biggest game gets Sunday afternoon. */
export const TV_SLOTS: TvSlot[] = [{ day: 'Sun', time: '16:30', shift: 1 }, { day: 'Sat', time: '17:30', shift: 0 }, { day: 'Mon', time: '20:00', shift: 2 }, { day: 'Sun', time: '14:00', shift: 1 }];
export const TV_FEE_SHARE = 0.25;
const DAY = 86_400_000;
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + 'T12:00:00Z') + n * DAY).toISOString().slice(0, 10);
const todayOf = (s: GameState) => s.today ?? s.calendar[Math.min(s.matchday, s.calendar.length) - 1]?.date ?? '';

/** How much the broadcaster wants a game. */
export function tvAppeal(s: GameState, f: Fixture, table?: Map<string, number>): number {
  const H = s.clubs[f.homeId], A = s.clubs[f.awayId];
  let v = (H?.reputation ?? 0) + (A?.reputation ?? 0);
  if (derbyName(s, f.homeId, f.awayId)) v += 25;
  // two clubs near each other near the top (once the table means something)
  const ph = table?.get(f.homeId), pa = table?.get(f.awayId);
  if (ph && pa && Math.abs(ph - pa) <= 3 && Math.min(ph, pa) <= 6) v += 15;
  return v;
}

/** Each day: league rounds on a Saturday about twelve days away get their TV picks (once). Returns the picks made. */
export function pickTv(s: GameState): Fixture[] {
  const today = todayOf(s);
  if (!today) return [];
  const made: Fixture[] = [];
  const done = (s.tvRounds ??= {});
  for (const slot of s.calendar) {
    if (slot.day !== 'Sat' || slot.date <= today || slot.date > addDays(today, 12)) continue;
    for (const l of s.world.leagues) {
      const key = `${s.year}:${l.id}:${slot.index}`;
      if (done[key]) continue;
      const fx = fixturesOf(s, l.id).filter((f) => f.matchday === slot.index && !f.result);
      if (!fx.length) continue;
      done[key] = true;
      const rows = leagueTableOf(s, l.id);
      const table = rows[0]?.p >= 3 ? new Map(rows.map((r, i) => [r.clubId, i + 1] as [string, number])) : undefined;
      const n = l.tier === 1 ? Math.min(TV_SLOTS.length, Math.floor(fx.length / 2.5)) : 1;
      const picks = fx.map((f) => ({ f, v: tvAppeal(s, f, table) })).sort((a, b) => b.v - a.v || a.f.id.localeCompare(b.f.id)).slice(0, n);
      picks.forEach(({ f }, i) => { const t = TV_SLOTS[i]; f.tv = { day: t.day, time: t.time, shift: t.shift }; made.push(f); });
    }
  }
  return made;
}

/** The TV fee for a picked game, to each club. */
export function tvFee(s: GameState, f: Fixture) {
  const l = s.world.leagues.find((x) => x.id === f.comp);
  return f.tv && l ? Math.round(l.tv * TV_FEE_SHARE) : 0;
}
/** The day a fixture is really played (a TV pick may move it to Sunday or Monday). */
export const playedOn = (f: Fixture) => (f.tv?.shift ? addDays(f.date, f.tv.shift) : f.date);
