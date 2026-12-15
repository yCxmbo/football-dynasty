import type { GameState } from './types';
import { cupPrize } from './finance';
import { asClub, isHuman } from './humans';
import { continentalSeasonRecord, continentalSeasonComplete } from './continental-lifecycle';

/** Pay progression prizes from the finalized, archived field. Match bonuses
 * and gate/TV receipts are already booked separately during matches. */
export function settleContinentalPrizes(s: GameState, id: string): boolean {
  if (s.comps[id]?.kind !== 'continental') return false;
  const record = continentalSeasonRecord(s, id);
  const archive = s.continentalCompetitionArchive?.[id]?.[record.year];
  if (!archive || record.finalizedYear !== record.year || !continentalSeasonComplete(s, id) ||
      archive.year !== record.year || archive.competitionId !== id ||
      s.continentalPrizeSettlements?.[id]?.[record.year]) return false;
  const cup = archive.state;
  if (!cup.winner || !cup.runnerUp || cup.winner !== s.cups[id].winner || cup.runnerUp !== s.cups[id].runnerUp) return false;
  const payments: Record<string, number> = {};
  if (!archive.entrants.length || new Set(archive.entrants).size !== archive.entrants.length) return false;
  for (const clubId of archive.entrants) {
    if (!s.clubs[clubId]) return false;
    const stage = clubId === cup.winner ? 'Winners' : clubId === cup.runnerUp ? 'Final' : cup.exits[clubId];
    if (!stage) return false;
    payments[clubId] = cupPrize(s, id, stage);
  }
  for (const [clubId, amount] of Object.entries(payments)) {
    s.clubs[clubId].balance += amount;
    if (isHuman(s, clubId)) asClub(s, clubId, () => { s.ledger.income.prize += amount; });
  }
  ((s.continentalPrizeSettlements ??= {})[id] ??= {})[record.year] = payments;
  return true;
}
