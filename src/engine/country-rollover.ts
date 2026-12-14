import type { GameState, DomesticCompetitionArchive } from './types';
import { leaguesOf, promotionsAndRelegations, resetLeagueCache, leagueTableOf } from './competitions';
import { domesticSeasonReadiness } from './domestic-progress';
import { independentDomesticYear } from './domestic-lifecycle';

export interface CountryRolloverPlan {
  country: string;
  year: number;
  outcomes: ReturnType<typeof promotionsAndRelegations>;
}

/** Calculate outcomes for one complete football pyramid without applying them.
 * All divisions must belong to the same domestic year and have finished their
 * regular rounds and associated playoffs. This avoids moving clubs between
 * divisions that are still playing. */
export function planCountryRollover(s: GameState, country: string): CountryRolloverPlan | undefined {
  const leagues = leaguesOf(s, country);
  if (!leagues.length) return undefined;
  const year = independentDomesticYear(s, leagues[0].id).year;
  if (!leagues.every(l => independentDomesticYear(s, l.id).year === year && domesticSeasonReadiness(s, l.id).ready)) return undefined;
  return { country, year, outcomes: promotionsAndRelegations(s, country) };
}

/** Snapshot completed standings and scores before club membership changes.
 * Only league and associated title/promotion playoff data is archived. */
function archiveCountrySeason(s: GameState, plan: CountryRolloverPlan): DomesticCompetitionArchive {
  const leagues = leaguesOf(s, plan.country);
  const ids = new Set(leagues.map(l => l.id));
  const playoffIds = Object.values(s.comps).filter(c => c.leagueId && ids.has(c.leagueId) && (c.kind === 'title' || c.kind === 'playoff')).map(c => c.id);
  const scope = new Set([...ids, ...playoffIds]);
  return {
    year: plan.year,
    standings: Object.fromEntries(leagues.map(l => [l.id, leagueTableOf(s, l.id).map((r, i) => ({
      clubId: r.clubId, pos: i + 1, p: r.p, w: r.w, d: r.d, l: r.l, gf: r.gf, ga: r.ga, pts: r.pts,
    }))])),
    champions: { ...plan.outcomes.champions },
    moves: Object.fromEntries(Object.entries(plan.outcomes.moves).map(([id, move]) => [id, { ...move }])),
    matches: s.fixtures.filter(f => scope.has(f.comp) && f.result).map(f => ({
      id: f.id, comp: f.comp, round: f.round, date: f.date, homeId: f.homeId, awayId: f.awayId,
      score: [...f.result!.score] as NonNullable<typeof f.result>['score'],
      ...(f.result!.pens ? { pens: [...f.result!.pens] as NonNullable<typeof f.result>['pens'] } : {}),
      ...(f.result!.winnerId ? { winnerId: f.result!.winnerId } : {}),
    })),
    playoffs: Object.fromEntries(playoffIds.filter(id => s.cups[id]).map(id => [id, JSON.parse(JSON.stringify(s.cups[id]))])),
  };
}

/** Apply membership changes only after validating the complete pyramid.
 * Preserve a snapshot of champions and moves before tables change. This
 * experimental operation must precede scoped fixture regeneration. */
export function applyCountrySportingOutcomes(s: GameState, country: string): boolean {
  const plan = planCountryRollover(s, country);
  if (!plan || (s.countrySportingOutcomes?.[country]?.year ?? -1) >= plan.year) return false;
  const ids = new Set(leaguesOf(s, country).map(l => l.id));
  const balance = new Map([...ids].map(id => [id, 0]));
  for (const [clubId, move] of Object.entries(plan.outcomes.moves)) {
    const club = s.clubs[clubId];
    if (!club?.league || !ids.has(club.league) || !ids.has(move.to) || club.league === move.to) return false;
    balance.set(club.league, balance.get(club.league)! - 1);
    balance.set(move.to, balance.get(move.to)! + 1);
  }
  if ([...balance.values()].some(n => n !== 0)) return false;
  if (s.domesticCompetitionArchive?.[country]?.[plan.year]) return false;
  const archive = archiveCountrySeason(s, plan);
  for (const [clubId, move] of Object.entries(plan.outcomes.moves)) s.clubs[clubId].league = move.to;
  ((s.domesticCompetitionArchive ??= {})[country] ??= {})[plan.year] = archive;
  resetLeagueCache(s);
  (s.countrySportingOutcomes ??= {})[country] = { year: plan.year, ...plan.outcomes };
  return true;
}
