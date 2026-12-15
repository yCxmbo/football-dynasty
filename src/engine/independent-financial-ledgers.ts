import type { GameState, IndependentFinancialArchive } from './types';
import { emptyLedger } from './finance';
import { asClub, isHuman } from './humans';

/** Close the finalized domestic year once per club. Preserve commitments and
 * cash balances; only managed clubs currently have detailed income/expense
 * ledgers. Capture AI clubs' closing financial position without inventing books. */
export function closeIndependentFinancialLedgers(s: GameState, country: string, year: number): boolean {
  if (!Number.isInteger(year) || year < 1000 || year > 9999) return false;
  const leagues = s.world.leagues.filter(l => l.country === country);
  if (!leagues.length || leagues.some(l => {
    const record = s.independentDomesticSeasons?.[l.id];
    return record?.year !== year || record.finalizedYear !== year;
  })) return false;
  const ids = new Set(leagues.map(l => l.id));
  const clubs = Object.values(s.clubs).filter(c => c.country === country && c.league && ids.has(c.league));
  if (!clubs.length || clubs.some(c => s.independentFinancialArchive?.[c.id]?.[year])) return false;
  const snapshots: IndependentFinancialArchive[] = [];
  for (const c of clubs) {
    const ledger = isHuman(s, c.id) ? asClub(s, c.id, () => s.ledger ? structuredClone(s.ledger) : undefined) : undefined;
    if (isHuman(s, c.id) && !ledger) return false;
    snapshots.push({
      year, country, clubId: c.id, balance: c.balance,
      transferBudget: c.transferBudget, wageBudget: c.wageBudget,
      outstandingInstallments: (s.installments ?? []).filter(i => i.clubId === c.id).reduce((sum, i) => sum + Math.max(0, i.remaining), 0),
      ...(ledger ? { ledger } : {}),
    });
  }
  for (const snapshot of snapshots) {
    ((s.independentFinancialArchive ??= {})[snapshot.clubId] ??= {})[year] = snapshot;
    if (snapshot.ledger) asClub(s, snapshot.clubId, () => {
      s.lastLedger = structuredClone(snapshot.ledger!);
      s.ledger = emptyLedger();
      s.ledger.balanceHistory.push(snapshot.balance);
    });
  }
  return true;
}
