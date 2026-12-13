import type { Fixture } from './types';

type Scheduled = Pick<Fixture, 'id' | 'date' | 'homeId' | 'awayId' | 'comp' | 'tv' | 'result'>;
export interface RescheduleOptions {
  /** Earliest eligible playing date, inclusive. */
  from: string;
  /** Latest eligible playing date, inclusive. */
  through: string;
  minimumGapDays?: number;
  /** Larger values protect higher-priority competitions first. */
  priorities?: Readonly<Record<string, number>>;
  /** Caller-protected fixtures, including knockout stages with dependencies. */
  protectedIds?: readonly string[];
}
export interface FixtureMove { fixtureId: string; from: string; to: string }
export interface ReschedulePlan { moves: FixtureMove[]; unresolved: string[] }

const DAY = 86_400_000;
function parse(date: string): number {
  const time = Date.parse(date);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== date) throw new RangeError('Invalid fixture date');
  return time;
}

/** Plan postponements only. Completed, past, televised and caller-protected
 * fixtures stay fixed. The caller must validate competition dependencies
 * and rebuild calendar slots before applying any proposed moves. */
export function planFixtureRescheduling(fixtures: readonly Scheduled[], options: RescheduleOptions): ReschedulePlan {
  const from = parse(options.from), through = parse(options.through);
  const gap = options.minimumGapDays ?? 3;
  if (through < from || !Number.isSafeInteger(gap) || gap < 1) throw new RangeError('Invalid rescheduling bounds');
  const protectedIds = new Set(options.protectedIds ?? []);
  const ids = new Set<string>();
  const entries = fixtures.map(f => {
    if (ids.has(f.id)) throw new RangeError('Duplicate fixture ID');
    ids.add(f.id);
    const time = parse(f.date) + (f.tv?.shift ?? 0) * DAY;
    return { f, time, fixed: !!f.result || !!f.tv || time < from || time > through || protectedIds.has(f.id) };
  });
  const occupied = new Map<string, number[]>();
  const clubs = (f: Scheduled) => new Set([f.homeId, f.awayId]);
  const book = (f: Scheduled, time: number) => {
    for (const id of clubs(f)) {
      const dates = occupied.get(id) ?? [];
      dates.push(time);
      occupied.set(id, dates);
    }
  };
  const fits = (f: Scheduled, time: number) => [...clubs(f)].every(id =>
    (occupied.get(id) ?? []).every(other => Math.abs(time - other) >= gap * DAY));
  const moves: FixtureMove[] = [], unresolved: string[] = [];
  const order = (a: typeof entries[number], b: typeof entries[number]) => a.time - b.time || a.f.id.localeCompare(b.f.id);
  for (const e of entries.filter(e => e.fixed).sort(order)) {
    if (!fits(e.f, e.time)) unresolved.push(e.f.id);
    book(e.f, e.time);
  }
  // Reserve every original date until its fixture is considered. This prevents
  // moving one game onto a date occupied by a later, potentially immovable game.
  const pending = entries.filter(e => !e.fixed).sort((a, b) =>
    (options.priorities?.[b.f.comp] ?? 0) - (options.priorities?.[a.f.comp] ?? 0) || order(a, b));
  for (const e of pending) book(e.f, e.time);
  for (const e of pending) {
    for (const id of clubs(e.f)) {
      const dates = occupied.get(id)!;
      dates.splice(dates.indexOf(e.time), 1);
    }
    if (fits(e.f, e.time)) { book(e.f, e.time); continue; }
    // Let the lower-priority fixture yield rather than moving the protected
    // higher-priority game merely because both original dates collide.
    const lower = pending.slice(pending.indexOf(e) + 1);
    const lowerDates = lower.filter(x => [...clubs(x.f)].some(id => clubs(e.f).has(id)) && Math.abs(x.time - e.time) < gap * DAY);
    for (const x of lowerDates) for (const id of clubs(x.f)) {
      const dates = occupied.get(id)!;
      dates.splice(dates.indexOf(x.time), 1);
    }
    const canKeep = fits(e.f, e.time);
    for (const x of lowerDates) book(x.f, x.time);
    if (canKeep) { book(e.f, e.time); continue; }
    let target = e.time + DAY;
    while (target <= through && !fits(e.f, target)) target += DAY;
    if (target > through) { unresolved.push(e.f.id); book(e.f, e.time); continue; }
    book(e.f, target);
    moves.push({ fixtureId: e.f.id, from: e.f.date, to: new Date(target).toISOString().slice(0, 10) });
  }
  return { moves, unresolved };
}
