import type { GameState, DomesticCompetitionArchive } from './types';
import { topLeague } from './competitions';
import { planContinentalQualification, type ContinentalQualificationPlan } from './continental-qualification';

function validDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const time = Date.parse(date);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === date;
}

function completedBy(matches: DomesticCompetitionArchive['matches'], cutoff: string): boolean {
  return !!matches?.length && matches.every(m => validDate(m.date) && m.date <= cutoff);
}

/** Select the latest fully archived domestic year available by the inclusive
 * qualification cutoff. Required cup and league results must be from the same
 * year; do not mix a newer league with an older cup. */
export function continentalSourceYears(s: GameState, cutoff: string): Record<string, number> | undefined {
  if (!validDate(cutoff)) return undefined;
  const countries = new Set(s.world.continental.flatMap(def => Object.entries(def.places).filter(([, n]) => n > 0).map(([country]) => country)));
  if (!countries.size) return undefined;
  const years: Record<string, number> = {};
  for (const country of countries) {
    const league = topLeague(s, country);
    if (!league) return undefined;
    const main = s.world.cups.find(c => c.country === country && c.main);
    const needsCup = main && s.world.continental.some(def => def.cupWinners && (def.places[country] ?? 0) > 0);
    const archives = Object.entries(s.domesticCompetitionArchive?.[country] ?? {})
      .filter(([key, archive]) => Number(key) === archive.year && Number.isInteger(archive.year) && archive.year >= 1000 && archive.year <= 9999)
      .map(([, archive]) => archive).sort((a, b) => b.year - a.year);
    const archive = archives.find(a => {
      if (!a.standings[league.id]?.length || !completedBy(a.matches, cutoff)) return false;
      if (!needsCup || !main) return true;
      const cup = s.domesticCupArchive?.[main.id]?.[a.year];
      return !!cup && cup.year === a.year && cup.country === country && cup.competitionId === main.id &&
        !!cup.state.winner && completedBy(cup.matches, cutoff);
    });
    if (!archive) return undefined;
    years[country] = archive.year;
  }
  return years;
}

export function planContinentalQualificationAt(s: GameState, cutoff: string): ContinentalQualificationPlan | undefined {
  const years = continentalSourceYears(s, cutoff);
  return years ? planContinentalQualification(s, years) : undefined;
}
