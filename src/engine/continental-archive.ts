import type { GameState, ContinentalCompetitionArchive } from './types';
import { tableOf } from './competitions';
import { continentalSeasonComplete, continentalSeasonRecord } from './continental-lifecycle';

/** Snapshot a fully completed continental competition without changing its
 * active fixtures, qualification, groups or lifecycle record. */
export function snapshotContinentalCompetition(s: GameState, id: string): ContinentalCompetitionArchive | undefined {
  if (!continentalSeasonComplete(s, id)) return undefined;
  const record = continentalSeasonRecord(s, id);
  if (!Number.isInteger(record.year) || record.year < 1000 || record.year > 9999) return undefined;
  const cup = s.cups[id];
  const fixtures = s.fixtures.filter(f => f.comp === id);
  const entrants = [...new Set(s.qualified[id] ?? [])];
  const groups = structuredClone(s.groups[id] ?? []);
  if (!entrants.length || entrants.some(club => !s.clubs[club])) return undefined;
  const field = new Set(entrants);
  if (!field.has(cup.winner!) || !field.has(cup.runnerUp!) || fixtures.some(f => !field.has(f.homeId) || !field.has(f.awayId))) return undefined;
  const grouped = groups.flat();
  if (groups.length && (new Set(grouped).size !== grouped.length || grouped.length !== entrants.length || grouped.some(club => !field.has(club)))) return undefined;
  if (record.qualification?.entrants.some(club => !field.has(club))) return undefined;
  return {
    year: record.year, competitionId: id,
    ...(record.qualification ? { qualification: structuredClone(record.qualification) } : {}),
    entrants, state: structuredClone(cup), groups,
    standings: groups.map((ids, group) => tableOf(s, id, ids, group).map((r, i) => ({
      clubId: r.clubId, pos: i + 1, p: r.p, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, pts: r.pts,
    }))),
    matches: fixtures.map(f => ({
      id: f.id, comp: f.comp, round: f.round, date: f.date,
      homeId: f.homeId, awayId: f.awayId, score: structuredClone(f.result!.score),
      ...(f.result!.pens ? { pens: structuredClone(f.result!.pens) } : {}),
      ...(f.result!.winnerId ? { winnerId: f.result!.winnerId } : {}),
    })),
  };
}

/** Archive only finalized seasons, with no partial writes or overwrites. */
export function archiveContinentalCompetition(s: GameState, id: string): boolean {
  if (s.comps[id]?.kind !== 'continental') return false;
  const record = continentalSeasonRecord(s, id);
  if (record.finalizedYear !== record.year || s.continentalCompetitionArchive?.[id]?.[record.year]) return false;
  const archive = snapshotContinentalCompetition(s, id);
  if (!archive) return false;
  ((s.continentalCompetitionArchive ??= {})[id] ??= {})[record.year] = archive;
  return true;
}
