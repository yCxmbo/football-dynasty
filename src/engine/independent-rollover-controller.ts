import { settleIndependentFreeAgents } from './independent-free-agents';
import type { GameState } from './types';
import { planCountryRollover } from './country-rollover';
import { continentalSeasonComplete } from './continental-lifecycle';
import { prepareAtomicDomesticRollover } from './atomic-domestic-rollover';
import { prepareAtomicContinentalRollover } from './atomic-continental-rollover';
import { dateOf } from './windows';

export interface IndependentRolloverCandidates {
  countries: string[];
  continental: string[];
}

/** Only explicitly enabled domestic pyramids and continental competitions
 * participate. Do not opt legacy careers in as a side effect of detection. */
export function independentRolloverCandidates(s: GameState): IndependentRolloverCandidates {
  const countries: string[] = [];
  const continental: string[] = [];
  if (Object.keys(s.pendingLive ?? {}).length) return { countries, continental };
  for (const country of [...new Set(s.world.leagues.map(l => l.country))].sort()) {
    const leagues = s.world.leagues.filter(l => l.country === country);
    if (!leagues.every(l => s.independentDomesticSeasons?.[l.id])) continue;
    const plan = planCountryRollover(s, country);
    if (!plan || (s.countrySportingOutcomes?.[country]?.year ?? -1) >= plan.year) continue;
    const ids = new Set(leagues.map(l => l.id));
    for (const c of Object.values(s.comps)) {
      if ((c.leagueId && ids.has(c.leagueId) && (c.kind === 'title' || c.kind === 'playoff')) ||
        (c.country === country && (c.kind === 'cup' || c.kind === 'super'))) ids.add(c.id);
    }
    if (s.calendar.some(slot => slot.index >= s.matchday && slot.entries.some(e => ids.has(e.comp)))) continue;
    if (s.fixtures.some(f => ids.has(f.comp) && (!f.result || f.matchday >= s.matchday))) continue;
    countries.push(country);
  }
  for (const c of Object.values(s.comps)) {
    if (c.kind === 'continental' && s.independentContinentalSeasons?.[c.id] && continentalSeasonComplete(s, c.id)) continental.push(c.id);
  }
  return { countries, continental: continental.sort() };
}

export interface IndependentRolloverResult {
  state: GameState;
  countries: string[];
  continental: string[];
  deferredCountries: string[];
  deferredContinental: string[];
}

/** Experimental orchestration at a completed slot boundary. Domestic archives
 * are installed first so continental qualification can consume them. Related
 * continental tiers roll as a batch only when all are explicitly enabled and
 * complete. Failed transactions leave the last accepted state unchanged.
 * This is not yet wired into live simulation ; other economic season settlement remains pending. */
export function prepareIndependentRollovers(s: GameState): IndependentRolloverResult {
  const candidates = independentRolloverCandidates(s);
  const result: IndependentRolloverResult = { state: s, countries: [], continental: [], deferredCountries: [], deferredContinental: [] };
  // Capture the simulation date before replacing any calendar slots.
  const cutoff = dateOf(s);
  for (const country of candidates.countries) {
    const draft = prepareAtomicDomesticRollover(result.state, country, { includeCups: true, settleContracts: true, settleFinances: true, settleDevelopment: true, renewSquads: true });
    if (!draft) { result.deferredCountries.push(country); continue; }
    if (!draft.today) draft.today = cutoff;
    result.state = draft;
    result.countries.push(country);
  }
  // Only install annual maintenance alongside a successful domestic rollover.
  // Never mutate the caller's state when no transaction was accepted.
  if (result.countries.length) settleIndependentFreeAgents(result.state);
  const all = Object.values(s.comps).filter(c => c.kind === 'continental').map(c => c.id);
  if (candidates.continental.length && candidates.continental.length === all.length) {
    const draft = prepareAtomicContinentalRollover(result.state, new Set(candidates.continental), cutoff, { settlePrizes: true });
    if (draft) {
      if (!draft.today) draft.today = cutoff;
      result.state = draft;
      result.continental = candidates.continental;
      return result;
    }
  }
  result.deferredContinental = candidates.continental;
  return result;
}
