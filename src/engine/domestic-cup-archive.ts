import type { GameState, DomesticCupArchive } from './types';
import { winnerOf, loserOf } from './competitions';

/** Snapshot only fully played domestic cups, including their final result.
 * The caller supplies the competition opening year; no shared-year assumption. */
export function snapshotDomesticCup(s: GameState, id: string, year: number): DomesticCupArchive | undefined {
  const comp = s.comps[id], cup = s.cups[id];
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return undefined;
  if (!comp?.country || (comp.kind !== 'cup' && comp.kind !== 'super') || !cup?.winner || !cup.runnerUp) return undefined;
  const matches = s.fixtures.filter(f => f.comp === id);
  if (!matches.length || matches.some(f => !f.result || f.matchday >= s.matchday)) return undefined;
  const finals = matches.filter(f => f.round === 'Final');
  if (finals.length !== 1 || winnerOf(finals[0]) !== cup.winner || loserOf(finals[0]) !== cup.runnerUp) return undefined;
  if (cup.winner === cup.runnerUp || !s.clubs[cup.winner] || !s.clubs[cup.runnerUp]) return undefined;
  return {
    year, competitionId: id, country: comp.country,
    state: structuredClone(cup),
    matches: matches.map(f => ({
      id: f.id, comp: f.comp, round: f.round, date: f.date,
      homeId: f.homeId, awayId: f.awayId,
      score: structuredClone(f.result!.score),
      ...(f.result!.pens ? { pens: structuredClone(f.result!.pens) } : {}),
      ...(f.result!.winnerId ? { winnerId: f.result!.winnerId } : {}),
    })),
  };
}

/** Archive a batch atomically; an incomplete or previously archived cup
 * prevents all writes. Existing fixtures and competition states stay intact. */
export function archiveDomesticCups(s: GameState, ids: ReadonlySet<string>, year: number): boolean {
  if (!ids.size) return false;
  const entries: DomesticCupArchive[] = [];
  for (const id of ids) {
    if (s.domesticCupArchive?.[id]?.[year]) return false;
    const entry = snapshotDomesticCup(s, id, year);
    if (!entry) return false;
    entries.push(entry);
  }
  for (const entry of entries) ((s.domesticCupArchive ??= {})[entry.competitionId] ??= {})[year] = entry;
  return true;
}
